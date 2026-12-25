"""Entrena, evalúa y exporta el clasificador de EnergiAI."""

import argparse
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer, TransformedTargetRegressor
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LinearRegression, LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix, f1_score, log_loss
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline, make_pipeline
from sklearn.preprocessing import FunctionTransformer, OneHotEncoder, StandardScaler

from preparar_datos import (
    COLUMNS, DATASET, EFFICIENT_BELOW, FEATURES, INEFFICIENT_ABOVE, LABELS, PROPERTIES, REAL,
    SEED, SIMULATED,
)


BASE = Path(__file__).resolve().parent
TARGET = "categoria"
PROFILE = [name for name in FEATURES if name != "consumo_kwh"]
VERSION = "argentina-v1"
MODEL_PATH = BASE / "artefactos" / "modelo.joblib"


def prepare(frame):
    if list(frame.columns) != COLUMNS:
        raise ValueError("Las columnas del dataset no coinciden con lo esperado")
    if frame.empty or frame.isna().any().any():
        raise ValueError("El dataset debe tener filas completas")
    if (
        not frame["consumo_kwh"].between(0, 99_999_999.99).all()
        or (frame["cantidad_equipos"] < 0).any()
        or not frame["horas_alto_consumo"].between(0, 24).all()
        or not frame["tipo_inmueble"].isin(PROPERTIES).all()
        or not frame["origen"].isin([REAL, SIMULATED]).all()
        or not frame[TARGET].isin(LABELS).all()
    ):
        raise ValueError("El dataset tiene valores fuera del contrato de datos")
    return frame


def pipeline(estimator, proportional=("consumo_kwh", "cantidad_equipos")):
    # El consumo se compara en proporción: pasar de 100 a 200 pesa como de 300 a 600.
    logarithm = make_pipeline(
        FunctionTransformer(np.log1p, feature_names_out="one-to-one"), StandardScaler(),
    )
    preprocessing = ColumnTransformer([
        ("proporcion", logarithm, list(proportional)),
        ("horas", StandardScaler(), ["horas_alto_consumo"]),
        ("inmueble", OneHotEncoder(categories=[PROPERTIES]), ["tipo_inmueble"]),
    ])
    return Pipeline([("preprocesamiento", preprocessing), ("clasificador", estimator)])


def train_expected(frame):
    """Estima el consumo habitual de un perfil sin mirar cuánto consume."""
    model = TransformedTargetRegressor(
        pipeline(LinearRegression(), ["cantidad_equipos"]), func=np.log, inverse_func=np.exp,
    )
    return model.fit(frame[PROFILE], frame["consumo_esperado_kwh"])


def agreement(model, expected, frame):
    """Proporción de casos en que la categoría coincide con la diferencia explicada."""
    ratio = frame["consumo_kwh"] / expected.predict(frame[PROFILE])
    explained = np.select(
        [ratio < EFFICIENT_BELOW, ratio <= INEFFICIENT_ABOVE], LABELS[:2], default=LABELS[2],
    )
    return float((model.predict(frame[FEATURES]) == explained).mean())


def evaluate(model, frame):
    actual = frame[TARGET]
    predicted = model.predict(frame[FEATURES])
    return {
        "filas": len(frame),
        "exactitud": float((actual == predicted).mean()),
        "f1_macro": f1_score(actual, predicted, labels=LABELS, average="macro", zero_division=0),
        "log_loss": log_loss(actual, model.predict_proba(frame[FEATURES]), labels=model.classes_),
        "matriz_confusion": confusion_matrix(actual, predicted, labels=LABELS).tolist(),
        "por_clase": classification_report(
            actual, predicted, labels=LABELS, output_dict=True, zero_division=0,
        ),
    }


def split(frame):
    def groups(part):
        return part["tipo_inmueble"] + part[TARGET]

    train_set, holdout = train_test_split(
        frame, test_size=0.30, stratify=groups(frame), random_state=SEED,
    )
    validation, test = train_test_split(
        holdout, test_size=0.50, stratify=groups(holdout), random_state=SEED,
    )
    return train_set, validation, test


def train(frame):
    train_set, validation, test = split(frame)
    candidates = {
        "clase_mayoritaria": DummyClassifier(strategy="most_frequent"),
        "regresion_logistica": LogisticRegression(max_iter=1000, random_state=SEED),
        "bosque_aleatorio": RandomForestClassifier(
            n_estimators=200, min_samples_leaf=12, random_state=SEED, n_jobs=-1,
        ),
    }
    models, scores = {}, {}
    for name, estimator in candidates.items():
        models[name] = pipeline(estimator).fit(train_set[FEATURES], train_set[TARGET])
        scores[name] = f1_score(
            validation[TARGET], models[name].predict(validation[FEATURES]),
            labels=LABELS, average="macro", zero_division=0,
        )

    best_name = max(scores, key=scores.get)
    model = models[best_name]
    expected = train_expected(train_set)
    return model, expected, {
        "modelo_version": VERSION,
        "modelo": best_name,
        "orden_clases": LABELS,
        "filas": {
            "entrenamiento": len(train_set), "validacion": len(validation), "prueba": len(test),
        },
        "validacion_f1_macro": scores,
        "prueba_hogares_reales": evaluate(model, test[test["origen"] == REAL]),
        "prueba_comercios_simulados": evaluate(model, test[test["origen"] == SIMULATED]),
        "prueba_por_inmueble": {
            name: evaluate(model, part)["f1_macro"] for name, part in test.groupby("tipo_inmueble")
        },
        "coincidencia_explicacion": agreement(model, expected, test),
    }


def save(model, expected, metrics, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump({"modelo_version": VERSION, "pipeline": model, "esperado": expected}, path)
    path.with_name("metricas.json").write_text(
        json.dumps(metrics, ensure_ascii=False, indent=2) + "\n", encoding="utf-8",
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dataset", type=Path, default=DATASET)
    parser.add_argument("--salida", type=Path, default=MODEL_PATH)
    args = parser.parse_args()
    model, expected, metrics = train(prepare(pd.read_csv(args.dataset)))
    save(model, expected, metrics, args.salida)
    print(f"{metrics['modelo']} | F1 macro en hogares reales: "
          f"{metrics['prueba_hogares_reales']['f1_macro']:.3f} | en comercios simulados: "
          f"{metrics['prueba_comercios_simulados']['f1_macro']:.3f}")
    print(f"Modelo: {args.salida}")


if __name__ == "__main__":
    main()
