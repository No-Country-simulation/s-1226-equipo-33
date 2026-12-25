"""Arma el dataset de EnergiAI con datos públicos de Argentina.

Hogares: microdatos de la ENGHo 2017-2018 (INDEC), con kWh declarados.
Comercios: simulados y ajustados al consumo medio que publica el ENRE.
"""

import argparse
import io
import urllib.request
import zipfile
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import cross_val_predict


BASE = Path(__file__).resolve().parent
RAW = BASE / "crudos"
DATASET = BASE / "consumo_argentina.csv"
SOURCE = "https://www.indec.gob.ar/ftp/cuadros/menusuperior/engho/engho2018_{}.zip"
SEED = 42

FEATURES = ["consumo_kwh", "cantidad_equipos", "tipo_inmueble", "horas_alto_consumo"]
COLUMNS = [*FEATURES, "consumo_esperado_kwh", "categoria", "origen"]
LABELS = ["Eficiente", "Moderado", "Ineficiente"]
PROPERTIES = ["Departamento", "Casa", "Local comercial"]
REAL, SIMULATED = "engho_indec", "simulado_enre"

# Consumo frente al esperado para un perfil parecido.
EFFICIENT_BELOW, INEFFICIENT_ABOVE = 0.80, 1.25

HOME_ELECTRICITY = "A0451101"
HOUSE, APARTMENT, GRID = 1, 4, 1
# Un kWh fuera de estos límites suele ser un error de carga (muchos hogares
# declararon "1"). El precio en pesos de 2017-2018 sirve para comprobarlo.
KWH_LIMITS = (20, 3000)
PRICE_LIMITS = (0.80, 8.00)

# Códigos de la ENGHo. Se excluyen lámparas, vehículos y artefactos a gas.
HIGH_POWER = [541103, 541105, 541204, 541401, 541402, 541405, 541501, 541502, 541503, 541505]
APPLIANCES = [
    *HIGH_POWER, 541106, 541107, 541108, 541109, 541110, 541111, 541201, 541202,
    541203, 541205, 541303, 541306, 541307, 541504,
]

# ENRE, octubre 2020 a septiembre 2021: 591.213 comercios (TG) usaron 3.341 GWh.
SHOP_MEAN_KWH = 3_341_000_000 / 591_213 / 12
SHOP_ROWS = 2500


def read(name, columns):
    path = RAW / f"engho2018_{name}.zip"
    if not path.is_file():
        print(f"Descargando {path.name} del INDEC")
        with urllib.request.urlopen(SOURCE.format(name), timeout=120) as response:
            content = response.read()
        if not zipfile.is_zipfile(io.BytesIO(content)):
            raise RuntimeError(f"El INDEC no devolvió un ZIP para {name}")
        RAW.mkdir(exist_ok=True)
        path.write_bytes(content)
    return pd.read_csv(path, sep="|", usecols=columns, encoding_errors="replace", low_memory=False)


def load_homes():
    spending = read("gastos", ["id", "articulo", "r_imputado", "cantidad", "unmed", "monto"])
    bills = spending[(spending["articulo"] == HOME_ELECTRICITY) & (spending["unmed"] == "W")]
    bills = bills.drop_duplicates("id", keep=False)
    bills = bills[bills["cantidad"].between(*KWH_LIMITS) & (bills["r_imputado"] == 2)]
    bills = bills[(bills["monto"] / bills["cantidad"]).between(*PRICE_LIMITS)]

    homes = read("hogares", ["id", "cv1c04", "ch09", "cantmiem", "trimestre", "region", "subregion"])
    homes = homes[homes["cv1c04"].isin([HOUSE, APARTMENT]) & (homes["ch09"] == GRID)]
    homes = homes.merge(bills[["id", "cantidad"]], on="id", validate="one_to_one").set_index("id")

    items = read("equipamiento", ["id", "articulo", "cg44", "ng45"])
    items = items[items["id"].isin(homes.index) & items["articulo"].isin(APPLIANCES)]
    items = items[pd.to_numeric(items["cg44"], errors="coerce") == 1]
    hours = pd.to_numeric(items["ng45"], errors="coerce")
    hours = hours.where(hours.between(0, 24) & items["articulo"].isin(HIGH_POWER), 0)

    homes["consumo_kwh"] = homes["cantidad"].round(2)
    homes["cantidad_equipos"] = items.groupby("id").size().reindex(homes.index, fill_value=0)
    # Suma de horas de los equipos de más potencia, con tope de un día.
    homes["horas_alto_consumo"] = (
        hours.groupby(items["id"]).sum().reindex(homes.index, fill_value=0).clip(upper=24).astype(int)
    )
    homes["tipo_inmueble"] = homes["cv1c04"].map({HOUSE: "Casa", APARTMENT: "Departamento"})

    # Para saber cuánto se espera de un hogar parecido se usan también su zona,
    # la época, las personas y qué equipos tiene.
    inventory = pd.crosstab(items["id"], items["articulo"]).reindex(homes.index, fill_value=0)
    context = pd.concat([
        homes[["cv1c04", "cantmiem", "trimestre", "region", "cantidad_equipos", "horas_alto_consumo"]],
        homes["subregion"].astype("category").cat.codes.rename("subregion"),
        inventory,
    ], axis=1)
    context.columns = context.columns.astype(str)
    return homes, context


def expected_homes(homes, context):
    """Predice cada hogar con un modelo que no lo vio al entrenar."""
    model = HistGradientBoostingRegressor(
        max_iter=150, learning_rate=0.05, max_leaf_nodes=12, min_samples_leaf=40, random_state=SEED,
    )
    return cross_val_predict(model, context, np.log(homes["consumo_kwh"]), cv=5)


def visible_profile(frame):
    return pd.DataFrame({
        "equipos": np.log1p(frame["cantidad_equipos"]), "horas": frame["horas_alto_consumo"],
    })


def simulate_shops(homes, expected, count=SHOP_ROWS, seed=SEED):
    """Usa el efecto de equipos y horas medido en hogares y la media del ENRE."""
    rng = np.random.default_rng(seed)
    observed = np.log(homes["consumo_kwh"])
    profile = LinearRegression().fit(visible_profile(homes), observed)
    context_spread = np.std(expected - profile.predict(visible_profile(homes)))
    consumption_spread = np.std(observed - expected)

    shops = pd.DataFrame({
        "cantidad_equipos": rng.integers(3, 25, count),
        "horas_alto_consumo": rng.integers(2, 13, count),
        "tipo_inmueble": "Local comercial",
    })
    reference = profile.predict(visible_profile(shops)) + rng.normal(0, context_spread, count)
    consumption = reference + rng.normal(0, consumption_spread, count)
    shift = np.log(SHOP_MEAN_KWH / np.exp(consumption).mean())
    shops["consumo_kwh"] = np.exp(consumption + shift).round(2)
    return shops, reference + shift


def label(frame, expected, origin):
    frame = frame.copy()
    frame["consumo_esperado_kwh"] = np.exp(expected).round(2)
    ratio = frame["consumo_kwh"] / frame["consumo_esperado_kwh"]
    frame["categoria"] = np.select(
        [ratio < EFFICIENT_BELOW, ratio <= INEFFICIENT_ABOVE], LABELS[:2], default=LABELS[2],
    )
    frame["origen"] = origin
    return frame[COLUMNS]


def build():
    homes, context = load_homes()
    expected = expected_homes(homes, context)
    shops, shops_expected = simulate_shops(homes, expected)
    frame = pd.concat([label(homes, expected, REAL), label(shops, shops_expected, SIMULATED)])
    # Se mezcla y se quita el identificador del INDEC.
    return frame.sample(frac=1, random_state=SEED).reset_index(drop=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--salida", type=Path, default=DATASET)
    args = parser.parse_args()
    frame = build()
    frame.to_csv(args.salida, index=False, lineterminator="\n")
    print(pd.crosstab(frame["tipo_inmueble"], frame["categoria"])[LABELS].to_string())
    print(frame.groupby("tipo_inmueble")["consumo_kwh"].describe().round(1).to_string())


if __name__ == "__main__":
    main()
