"""Entrena, evalúa y exporta el clasificador de EnergiAI."""

import argparse
import json
from pathlib import Path

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix, f1_score, log_loss
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from generar_dataset import FIELDS, PROFILES, generate_rows


BASE = Path(__file__).resolve().parent
FEATURES = list(FIELDS[:-1])
TARGET = FIELDS[-1]
LABELS = ["Eficiente", "Moderado", "Ineficiente"]
VERSION = "simulado-v1"
SEED = 42
DATASET = BASE / "consumo_simulado.csv"
MODEL_PATH = BASE / "artefactos" / "modelo.joblib"


def prepare(frame):
    if list(frame.columns) != list(FIELDS):
        raise ValueError("Las columnas del dataset no coinciden con el contrato")

    frame = frame.drop_duplicates().copy()
    if frame.empty or frame.isna().any().any():
        raise ValueError("El dataset debe tener filas completas")
    frame["uso_horario_pico"] = (
        frame["uso_horario_pico"].astype(str).str.lower().map({"true": 1, "false": 0})
    )
    for field in ("consumo_kwh", "cantidad_equipos", "horas_alto_consumo"):
        frame[field] = pd.to_numeric(frame[field], errors="raise")
    if (
        frame["uso_horario_pico"].isna().any()
        or not frame["consumo_kwh"].between(0, 99_999_999.99).all()
        or not frame["cantidad_equipos"].between(0, 2_147_483_647).all()
        or not frame["horas_alto_consumo"].between(0, 24).all()
        or (frame[["cantidad_equipos", "horas_alto_consumo"]] % 1 != 0).any().any()
        or not frame["tipo_inmueble"].isin(PROFILES).all()
        or not frame[TARGET].isin(LABELS).all()
    ):
        raise ValueError("El dataset tiene valores fuera del contrato de datos")
    return frame


def pipeline(estimator):
    preprocessing = ColumnTransformer([
        ("numeros", StandardScaler(), [FEATURES[0], FEATURES[2], FEATURES[4]]),
        ("pico", "passthrough", ["uso_horario_pico"]),
        ("inmueble", OneHotEncoder(), ["tipo_inmueble"]),
    ])
    return Pipeline([("preprocesamiento", preprocessing), ("clasificador", estimator)])


def evaluate(model, frame):
    features = frame[FEATURES]
    actual = frame[TARGET]
    predicted = model.predict(features)
    by_property = {
        name: f1_score(actual.iloc[positions], predicted[positions], labels=LABELS,
                       average="macro", zero_division=0)
        for name, positions in frame.groupby("tipo_inmueble").indices.items()
    }
    return {
        "f1_macro": f1_score(actual, predicted, labels=LABELS, average="macro", zero_division=0),
        "log_loss": log_loss(actual, model.predict_proba(features), labels=model.classes_),
        "matriz_confusion": confusion_matrix(actual, predicted, labels=LABELS).tolist(),
        "por_clase": classification_report(actual, predicted, labels=LABELS,
                                          output_dict=True, zero_division=0),
        "f1_macro_por_inmueble": by_property,
    }


def train(frame):
    train_set, holdout = train_test_split(
        frame, test_size=0.30, stratify=frame[TARGET], random_state=SEED,
    )
    validation, test = train_test_split(
        holdout, test_size=0.50, stratify=holdout[TARGET], random_state=SEED,
    )
    candidates = {
        "clase_mayoritaria": DummyClassifier(strategy="most_frequent"),
        "regresion_logistica": LogisticRegression(max_iter=1000, random_state=SEED),
        "bosque_aleatorio": RandomForestClassifier(
            n_estimators=200, min_samples_leaf=12, random_state=SEED, n_jobs=-1,
        ),
    }
    models = {}
    scores = {}
    for name, estimator in candidates.items():
        model = pipeline(estimator).fit(train_set[FEATURES], train_set[TARGET])
        models[name] = model
        scores[name] = f1_score(
            validation[TARGET], model.predict(validation[FEATURES]),
            labels=LABELS, average="macro", zero_division=0,
        )

    best_name = max(scores, key=scores.get)
    model = models[best_name]
    external = pd.DataFrame(generate_rows(1200, 2027), columns=FIELDS)
    # Quita coincidencias exactas de la segunda muestra con el dataset inicial.
    external = prepare(external).merge(frame, on=list(FIELDS), how="left", indicator=True)
    external = external.loc[external["_merge"] == "left_only", list(FIELDS)]
    return model, {
        "modelo_version": VERSION,
        "modelo": best_name,
        "orden_clases": LABELS,
        "filas": {
            "entrenamiento": len(train_set), "validacion": len(validation),
            "prueba": len(test), "segunda_simulacion": len(external),
        },
        "validacion_f1_macro": scores,
        "prueba": evaluate(model, test),
        "segunda_simulacion": evaluate(model, external),
    }


def save(model, metrics, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump({"modelo_version": VERSION, "pipeline": model}, path)
    path.with_name("metricas.json").write_text(
        json.dumps(metrics, ensure_ascii=False, indent=2) + "\n", encoding="utf-8",
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dataset", type=Path, default=DATASET)
    parser.add_argument("--salida", type=Path, default=MODEL_PATH)
    args = parser.parse_args()
    model, metrics = train(prepare(pd.read_csv(args.dataset)))
    save(model, metrics, args.salida)
    print(f"{metrics['modelo']} | F1 macro de prueba: {metrics['prueba']['f1_macro']:.3f}")
    print(f"Modelo: {args.salida}")


if __name__ == "__main__":
    main()
