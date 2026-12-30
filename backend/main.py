from fastapi import FastAPI

app = FastAPI(title="Biomecanica TFG API")

@app.get("/health")
def health():
    return {"status": "ok"}
