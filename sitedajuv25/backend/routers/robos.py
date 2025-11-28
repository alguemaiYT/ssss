from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Dict, Any
from db.database import get_db
from db.models import Robo
from db.schemas import RoboCreate, RoboUpdate, RoboResponse

router = APIRouter()


@router.get("/")
def get_robos(db: Session = Depends(get_db)) -> Dict[str, Any]:
    robos = db.query(Robo).all()
    result = {}
    for robo in robos:
        result[robo.nome] = {
            "equipe": robo.equipe,
            "classe": robo.classe,
            "peso": robo.peso,
            "descricao": robo.descricao,
            "fotoBase64": robo.foto_base64,
            "pontos": robo.pontos,
            "criadoEm": robo.created_at.timestamp() * 1000 if robo.created_at else None,
            "atualizadoEm": (
                robo.updated_at.timestamp() * 1000 if robo.updated_at else None
            ),
        }
    return result


@router.get("/{nome}")
def get_robo(nome: str, db: Session = Depends(get_db)):
    robo = db.query(Robo).filter(Robo.nome == nome).first()
    if not robo:
        raise HTTPException(status_code=404, detail="Robo nao encontrado")
    return {
        "nome": robo.nome,
        "equipe": robo.equipe,
        "classe": robo.classe,
        "peso": robo.peso,
        "descricao": robo.descricao,
        "fotoBase64": robo.foto_base64,
        "pontos": robo.pontos,
    }


@router.post("/")
def create_or_update_robo(data: RoboCreate, db: Session = Depends(get_db)):
    robo = db.query(Robo).filter(Robo.nome == data.nome).first()

    if robo:
        robo.equipe = data.equipe
        robo.classe = data.classe
        robo.peso = data.peso
        robo.descricao = data.descricao
        if data.foto_base64:
            robo.foto_base64 = data.foto_base64
    else:
        robo = Robo(
            nome=data.nome,
            equipe=data.equipe,
            classe=data.classe,
            peso=data.peso,
            descricao=data.descricao,
            foto_base64=data.foto_base64,
            pontos=0,
        )
        db.add(robo)

    db.commit()
    db.refresh(robo)

    return {
        "nome": robo.nome,
        "equipe": robo.equipe,
        "classe": robo.classe,
        "peso": robo.peso,
        "descricao": robo.descricao,
        "fotoBase64": robo.foto_base64,
        "pontos": robo.pontos,
    }


@router.put("/{nome}/pontos")
def update_robo_pontos(nome: str, pontos: float, db: Session = Depends(get_db)):
    robo = db.query(Robo).filter(Robo.nome == nome).first()
    if not robo:
        raise HTTPException(status_code=404, detail="Robo nao encontrado")

    robo.pontos = pontos
    db.commit()
    return {"success": True}


@router.delete("/{nome}")
def delete_robo(nome: str, db: Session = Depends(get_db)):
    robo = db.query(Robo).filter(Robo.nome == nome).first()
    if not robo:
        raise HTTPException(status_code=404, detail="Robo nao encontrado")

    db.delete(robo)
    db.commit()
    return {"success": True, "message": f"Robo {nome} excluido"}
