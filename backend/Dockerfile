FROM python:3.13-slim

COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

WORKDIR /app

COPY pyproject.toml ./
RUN uv sync

ENV PATH="/app/.venv/bin:$PATH"

COPY src/ ./src/

CMD ["fastapi", "run", "src/main.py", "--port", "8000"]
