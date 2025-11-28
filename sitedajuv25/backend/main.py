from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, RedirectResponse
import os

from db.database import engine, Base, SessionLocal
from db.models import User, Competicao
from utils.security import get_password_hash
from routers import (
    auth_router,
    competicao_router,
    robos_router,
    partidas_router,
    relatorios_router,
)

# Criar tabelas
Base.metadata.create_all(bind=engine)

app = FastAPI(title="TRIF 2025 API", version="1.0.0")

# ============================================
# CORS
# ============================================
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================
# Rotas da API
# ============================================
app.include_router(auth_router, prefix="/auth", tags=["Auth"])
app.include_router(competicao_router, prefix="/competicao", tags=["Competicao"])
app.include_router(robos_router, prefix="/robos", tags=["Robos"])
app.include_router(partidas_router, prefix="/partidas", tags=["Partidas"])
app.include_router(relatorios_router, prefix="/relatorios", tags=["Relatorios"])

# ============================================
# Caminho do Frontend
# ============================================
frontend_path = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "..",
    "frontend"
)
frontend_path = os.path.abspath(frontend_path)

print(f"Frontend path: {frontend_path}")
print(f"Frontend exists: {os.path.exists(frontend_path)}")

# ============================================
# Rota raiz
# ============================================
@app.get("/")
def root():
    return RedirectResponse(url="/login.html")


# ============================================
# HTML
# ============================================
@app.get("/login.html")
def serve_login():
    file_path = os.path.join(frontend_path, "login.html")
    if os.path.exists(file_path):
        return FileResponse(file_path, media_type="text/html")
    return {"error": "login.html nao encontrado"}


@app.get("/admin.html")
def serve_admin():
    file_path = os.path.join(frontend_path, "pages", "admin.html")
    if os.path.exists(file_path):
        return FileResponse(file_path, media_type="text/html")
    return {"error": "admin.html nao encontrado"}


@app.get("/staff.html")
def serve_staff():
    file_path = os.path.join(frontend_path, "pages", "staff.html")
    if os.path.exists(file_path):
        return FileResponse(file_path, media_type="text/html")
    return {"error": "staff.html nao encontrado"}


@app.get("/jurado.html")
def serve_jurado():
    file_path = os.path.join(frontend_path, "pages", "jurado.html")
    if os.path.exists(file_path):
        return FileResponse(file_path, media_type="text/html")
    return {"error": "jurado.html nao encontrado"}


# ============================================
# Arquivos estáticos CSS e JS
# ============================================
def serve_static(filename, subdir="js", mime="application/javascript"):
    file_path = os.path.join(frontend_path, subdir, filename)
    if os.path.exists(file_path):
        return FileResponse(file_path, media_type=mime)
    return {"error": f"{filename} nao encontrado"}


@app.get("/style.css")
def serve_style():
    return serve_static("style.css", subdir="css", mime="text/css")


@app.get("/api.js")
def serve_api_js():
    return serve_static("api.js")


@app.get("/auth.js")
def serve_auth_js():
    return serve_static("auth.js")


@app.get("/data.js")
def serve_data_js():
    return serve_static("data.js")


@app.get("/utils.js")
def serve_utils_js():
    return serve_static("utils.js")


@app.get("/dashboard.js")
def serve_dashboard_js():
    return serve_static("dashboard.js")


@app.get("/shared.js")
def serve_shared_js():
    return serve_static("shared.js")


@app.get("/combate-staff.js")
def serve_combate_staff_js():
    return serve_static("combate-staff.js")


@app.get("/combate-jurado.js")
def serve_combate_jurado_js():
    return serve_static("combate-jurado.js")


# ============================================
# Health Check
# ============================================
@app.get("/health")
def health():
    return {"status": "ok"}


# ============================================
# Limpar Tudo
# ============================================
@app.delete("/clear-all")
def clear_all_data():
    db = SessionLocal()
    try:
        from db.models import Partida, Relatorio, Robo

        # Apaga dados (ordem evita FK error)
        db.query(Partida).delete()
        db.query(Relatorio).delete()
        db.query(Robo).delete()

        comp = db.query(Competicao).first()
        if comp:
            comp.nome = ""
            comp.local = ""
            comp.data = ""
            comp.descricao = ""

        db.commit()
        return {"success": True, "message": "Todos os dados foram apagados"}
    finally:
        db.close()


# ============================================
# Startup: criar usuários padrão
# ============================================
@app.on_event("startup")
def startup_event():
    db = SessionLocal()
    try:
        if db.query(User).count() == 0:
            users = [
                User(
                    username="admin",
                    password_hash=get_password_hash("admin"),
                    role="admin",
                    name="Administrador",
                ),
                User(
                    username="staff",
                    password_hash=get_password_hash("staff"),
                    role="staff",
                    name="Staff",
                ),
                User(
                    username="jurado1",
                    password_hash=get_password_hash("jurado1"),
                    role="jurado",
                    name="Jurado 1",
                    jurado_id=1,
                ),
                User(
                    username="jurado2",
                    password_hash=get_password_hash("jurado2"),
                    role="jurado",
                    name="Jurado 2",
                    jurado_id=2,
                ),
                User(
                    username="jurado3",
                    password_hash=get_password_hash("jurado3"),
                    role="jurado",
                    name="Jurado 3",
                    jurado_id=3,
                ),
            ]
            for user in users:
                db.add(user)
            db.commit()
            print("Usuarios padrao criados!")

        if db.query(Competicao).count() == 0:
            comp = Competicao(nome="", local="", data="", descricao="")
            db.add(comp)
            db.commit()
            print("Competicao padrao criada!")
    finally:
        db.close()


# ============================================
# Local Run
# ============================================
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=80)
