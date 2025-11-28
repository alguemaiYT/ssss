from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from db.database import get_db
from db.models import Competicao
from db.schemas import CompeticaoBase, CompeticaoResponse

router = APIRouter()


@router.get("/", response_model=CompeticaoResponse)
def get_competicao(db: Session = Depends(get_db)):
    competicao = db.query(Competicao).first()
    if not competicao:
        competicao = Competicao(nome="", local="", data="", descricao="")
        db.add(competicao)
        db.commit()
        db.refresh(competicao)
    return competicao


@router.put("/", response_model=CompeticaoResponse)
def update_competicao(data: CompeticaoBase, db: Session = Depends(get_db)):
    competicao = db.query(Competicao).first()
    if not competicao:
        competicao = Competicao(**data.dict())
        db.add(competicao)
    else:
        for key, value in data.dict().items():
            setattr(competicao, key, value)

    db.commit()
    db.refresh(competicao)
    return competicao
