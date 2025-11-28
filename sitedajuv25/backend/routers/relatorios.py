from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from db.database import get_db
from db. models import Relatorio
from db.schemas import RelatorioCreate

router = APIRouter()

@router.get("/")
def get_relatorios(db: Session = Depends(get_db)):
    relatorios = db.query(Relatorio). order_by(Relatorio.id).all()
    result = []
    for r in relatorios:
        result. append({
            "id": r.id,
            "robo": r.robo,
            "tipo": r.tipo,
            "resultados": r.resultados,
            "criadoEm": r.created_at.timestamp() * 1000 if r.created_at else None
        })
    return result

@router. post("/")
def create_relatorio(data: RelatorioCreate, db: Session = Depends(get_db)):
    relatorio = Relatorio(
        robo=data.robo,
        tipo=data.tipo,
        resultados=data.resultados
    )

    db.add(relatorio)
    db.commit()
    db.refresh(relatorio)

    return {
        "id": relatorio.id,
        "robo": relatorio.robo,
        "tipo": relatorio.tipo,
        "resultados": relatorio. resultados,
        "criadoEm": relatorio. created_at.timestamp() * 1000
    }

@router.delete("/all")
def clear_all_relatorios(db: Session = Depends(get_db)):
    db. query(Relatorio).delete()
    db.commit()
    return {"success": True}