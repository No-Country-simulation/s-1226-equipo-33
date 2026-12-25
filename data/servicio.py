"""Servicio interno de predicción consumido por Spring Boot."""

from contextlib import asynccontextmanager
from decimal import Decimal
from typing import Literal

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, Request
from pydantic import BaseModel, Field, field_validator

from entrenar import FEATURES, LABELS, MODEL_PATH, PROFILE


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
    consumo_esperado_kwh: float = Field(ge=0)
    categoria_objetivo: Literal["Eficiente", "Moderado"] | None
    consumo_objetivo_kwh: int | None


def find_goal(model, frame, category):
    """Busca el mayor consumo entero con el que el modelo daría una categoría mejor."""
    better = LABELS[:LABELS.index(category)]

    def categories(consumption):
        rows = frame.loc[frame.index.repeat(len(consumption))].assign(consumo_kwh=consumption)
        return model.predict(rows)

    low, high = 0, int(np.ceil(frame["consumo_kwh"].iloc[0]))
    if not better or categories([0])[0] not in better:
        return None, None
    # A más consumo la categoría nunca mejora, así que basta con acotar el cambio.
    while high - low > 1:
        points = np.unique(np.linspace(low, high, 100, dtype=int))
        last = int(np.isin(categories(points), better).sum()) - 1
        low, high = int(points[last]), int(points[min(last + 1, len(points) - 1)])
    return str(categories([low])[0]), low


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
    category = str(model.classes_[best])
    goal_category, goal = find_goal(model, frame, category)
    return Prediction(
        categoria=category,
        probabilidad=round(float(probabilities[best]), 3),
        modelo_version=artifact["modelo_version"],
        consumo_esperado_kwh=round(float(artifact["esperado"].predict(frame[PROFILE])[0]), 2),
        categoria_objetivo=goal_category,
        consumo_objetivo_kwh=goal,
    )
