"""Genera perfiles de consumo simulados para el contrato de EnergiAI."""

import argparse
import csv
import random
from pathlib import Path


FIELDS = (
    "consumo_kwh",
    "uso_horario_pico",
    "cantidad_equipos",
    "tipo_inmueble",
    "horas_alto_consumo",
    "categoria",
)

# Supuestos de simulación, no valores medidos. Cada perfil define rangos y
# referencias para el consumo base, los equipos y la actividad diaria.
PROFILES = {
    "Departamento": ((3, 12), (1, 7), 45, 8, 14),
    "Casa": ((5, 20), (2, 10), 65, 10, 18),
    "Local comercial": ((6, 24), (3, 12), 80, 12, 20),
}


def category_for(excess_ratio):
    if excess_ratio <= 1.10:
        return "Eficiente"
    if excess_ratio <= 1.30:
        return "Moderado"
    return "Ineficiente"


def generate_rows(count, seed):
    rng = random.Random(seed)
    properties = tuple(PROFILES)
    for index in range(count):
        property_type = properties[index % len(properties)]
        equipment_range, hours_range, base_kwh, per_device, per_hour = PROFILES[
            property_type
        ]
        equipment_count = rng.randint(*equipment_range)
        high_use_hours = rng.randint(*hours_range)
        # Inicio en hora local de Buenos Aires. La ventana puede cruzar medianoche.
        start = rng.randint(6 * 60, 21 * 60)
        uses_peak = any(
            18 * 60 <= (start + minute) % (24 * 60) < 23 * 60
            for minute in range(high_use_hours * 60)
        )

        # Para la misma actividad, hay variación por potencia, ocupación y clima.
        # El modelo no recibe esa variación individual ni el exceso simulado.
        reference = base_kwh + equipment_count * per_device + high_use_hours * per_hour
        comparable_consumption = reference * rng.uniform(0.85, 1.15)
        excess_ratio = rng.uniform(0.75, 1.65)
        consumption = comparable_consumption * excess_ratio

        yield (
            f"{consumption:.2f}",
            str(uses_peak).lower(),
            equipment_count,
            property_type,
            high_use_hours,
            category_for(excess_ratio),
        )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--filas", type=int, default=3600)
    parser.add_argument("--semilla", type=int, default=42)
    parser.add_argument(
        "--salida",
        type=Path,
        default=Path(__file__).with_name("consumo_simulado.csv"),
    )
    args = parser.parse_args()
    if args.filas < 1:
        parser.error("--filas debe ser mayor que cero")

    # El mismo archivo debe salir de la misma semilla en Windows y Linux.
    with args.salida.open("w", encoding="utf-8", newline="") as output:
        writer = csv.writer(output, lineterminator="\n")
        writer.writerow(FIELDS)
        writer.writerows(generate_rows(args.filas, args.semilla))


if __name__ == "__main__":
    main()
