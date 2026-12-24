FROM python:3.12-slim

WORKDIR /app

# Install system dependencies (needed for compiling some packages if binary wheel isn't used)
RUN apt-get update && apt-get install -y \
    gcc \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements and install
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend source code
COPY backend/ .
# Plafonds lus par main.py dans ../etl
COPY etl/plafonds_ressources.json /etl/plafonds_ressources.json

# Expose port
EXPOSE 8000

# Start FastAPI server
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
