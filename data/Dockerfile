FROM python:3.13-slim-trixie
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY preparar_datos.py entrenar.py servicio.py consumo_argentina.csv ./
# El modelo se entrena aquí con las mismas versiones que lo van a servir.
RUN python entrenar.py
USER nobody
EXPOSE 8000
CMD ["uvicorn", "servicio:app", "--host", "0.0.0.0", "--port", "8000"]
