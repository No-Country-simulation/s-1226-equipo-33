"""Servicio interno de predicción consumido por Spring Boot."""

from contextlib import asynccontextmanager
from decimal import Decimal
from typing import Literal

import joblib
import pandas as pd
from fastapi import FastAPI, Request
from pydantic import BaseModel, Field, field_validator

from entrenar import FEATURES, MODEL_PATH


class AnalysisInput(BaseModel):
    consumo_kwh: Decimal = Field(ge=0, max_digits=10, decimal_places=2)
    uso_horario_pico: bool = Field(strict=True)
    cantidad_equipos: int = Field(strict=True, ge=0, le=2_147_483_647)
    tipo_inmueble: Literal["Departamento", "Casa", "Local comercial"]
    horas_alto_consumo: int = Field(strict=True, ge=0, le=24)

    @field_validator("tipo_inmueble", mode="before")
    @classmethod
    def trim_property_type(cls, value):
        return value.strip() if isinstance(value, str) else value


class Prediction(BaseModel):
    categoria: Literal["Eficiente", "Moderado", "Ineficiente"]
    probabilidad: float = Field(ge=0, le=1)
    modelo_version: str


@asynccontextmanager
async def lifespan(app: FastAPI):
    if not MODEL_PATH.is_file():
        raise RuntimeError("Falta el modelo. Ejecuta python data/entrenar.py")
    app.state.artifact = joblib.load(MODEL_PATH)
    yield


app = FastAPI(title="EnergiAI · Predicción", lifespan=lifespan)


@app.get("/health")
def health(request: Request):
    return {"estado": "ok", "modelo_version": request.app.state.artifact["modelo_version"]}


@app.post("/predict", response_model=Prediction)
def predict(payload: AnalysisInput, request: Request):
    artifact = request.app.state.artifact
    model = artifact["pipeline"]
    fields = payload.model_dump()
    fields["consumo_kwh"] = float(payload.consumo_kwh)
    # El horario pico no entra al modelo: Spring lo usa para las recomendaciones.
    frame = pd.DataFrame([fields], columns=FEATURES)
    probabilities = model.predict_proba(frame)[0]
    best = probabilities.argmax()
    return Prediction(
        categoria=model.classes_[best],
        probabilidad=round(float(probabilities[best]), 3),
        modelo_version=artifact["modelo_version"],
    )
