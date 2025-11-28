from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from db.database import get_db
from db.models import Partida, Robo
from db.schemas import (
    PartidaCreate,
    JulgamentoAgressividade,
    DanoConsensual,
    PartidaResponse,
)

router = APIRouter()

MATRIZ_DANO = {
    "Trivial": {
        "Trivial": [9, 9],
        "Cosmetico": [10, 8],
        "Menor": [12, 6],
        "Significativo": [14, 4],
        "Maior": [16, 2],
        "Massivo": [18, 0],
    },
    "Cosmetico": {
        "Trivial": [8, 10],
        "Cosmetico": [9, 9],
        "Menor": [10, 8],
        "Significativo": [12, 6],
        "Maior": [14, 4],
        "Massivo": [17, 1],
    },
    "Menor": {
        "Trivial": [6, 12],
        "Cosmetico": [8, 10],
        "Menor": [9, 9],
        "Significativo": [11, 7],
        "Maior": [13, 5],
        "Massivo": [15, 3],
    },
    "Significativo": {
        "Trivial": [4, 14],
        "Cosmetico": [6, 12],
        "Menor": [7, 11],
        "Significativo": [9, 9],
        "Maior": [11, 7],
        "Massivo": [13, 5],
    },
    "Maior": {
        "Trivial": [2, 16],
        "Cosmetico": [4, 14],
        "Menor": [5, 13],
        "Significativo": [7, 11],
        "Maior": [9, 9],
        "Massivo": [11, 7],
    },
    "Massivo": {
        "Trivial": [0, 18],
        "Cosmetico": [1, 17],
        "Menor": [3, 15],
        "Significativo": [5, 13],
        "Maior": [7, 11],
        "Massivo": [9, 9],
    },
}


def calcular_pontos_dano(dano_r1: str, dano_r2: str):
    return MATRIZ_DANO[dano_r1][dano_r2]


@router.get("/")
def get_partidas(db: Session = Depends(get_db)):
    partidas = db.query(Partida).order_by(Partida.id).all()
    result = []
    for p in partidas:
        result.append(
            {
                "id": p.partida_id,
                "robo1": p.robo1,
                "robo2": p.robo2,
                "status": p.status,
                "danoConsensual": p.dano_consensual,
                "juradoResponsavelDano": p.jurado_responsavel_dano,
                "julgamentos": p.julgamentos
                or {"jurado1": [], "jurado2": [], "jurado3": []},
                "resultado": p.resultado,
                "criadaEm": p.created_at.timestamp() * 1000 if p.created_at else None,
            }
        )
    return result


@router.get("/atual")
def get_partida_atual(db: Session = Depends(get_db)):
    partida = (
        db.query(Partida)
        .filter(Partida.status != "finalizada")
        .order_by(Partida.id.desc())
        .first()
    )
    if not partida:
        partida = db.query(Partida).order_by(Partida.id.desc()).first()

    if not partida:
        return None

    return {
        "id": partida.partida_id,
        "robo1": partida.robo1,
        "robo2": partida.robo2,
        "status": partida.status,
        "danoConsensual": partida.dano_consensual,
        "juradoResponsavelDano": partida.jurado_responsavel_dano,
        "julgamentos": partida.julgamentos
        or {"jurado1": [], "jurado2": [], "jurado3": []},
        "resultado": partida.resultado,
        "criadaEm": (
            partida.created_at.timestamp() * 1000 if partida.created_at else None
        ),
    }


@router.get("/{partida_id}")
def get_partida(partida_id: str, db: Session = Depends(get_db)):
    partida = db.query(Partida).filter(Partida.partida_id == partida_id).first()
    if not partida:
        raise HTTPException(status_code=404, detail="Partida nao encontrada")

    return {
        "id": partida.partida_id,
        "robo1": partida.robo1,
        "robo2": partida.robo2,
        "status": partida.status,
        "danoConsensual": partida.dano_consensual,
        "juradoResponsavelDano": partida.jurado_responsavel_dano,
        "julgamentos": partida.julgamentos
        or {"jurado1": [], "jurado2": [], "jurado3": []},
        "resultado": partida.resultado,
        "criadaEm": (
            partida.created_at.timestamp() * 1000 if partida.created_at else None
        ),
    }


@router.post("/")
def create_partida(data: PartidaCreate, db: Session = Depends(get_db)):
    count = db.query(Partida).count()
    partida_id = str(count + 1).zfill(3)

    partida = Partida(
        partida_id=partida_id,
        robo1=data.robo1,
        robo2=data.robo2,
        status="aguardando_agressividade",
        julgamentos={"jurado1": [], "jurado2": [], "jurado3": []},
    )

    db.add(partida)
    db.commit()
    db.refresh(partida)

    return {
        "id": partida.partida_id,
        "robo1": partida.robo1,
        "robo2": partida.robo2,
        "status": partida.status,
        "julgamentos": partida.julgamentos,
        "criadaEm": partida.created_at.timestamp() * 1000,
    }


@router.post("/julgamento-agressividade")
def add_julgamento_agressividade(
    data: JulgamentoAgressividade, db: Session = Depends(get_db)
):
    partida = db.query(Partida).filter(Partida.partida_id == data.partida_id).first()
    if not partida:
        raise HTTPException(status_code=404, detail="Partida nao encontrada")

    jurado_key = f"jurado{data.jurado_id}"
    julgamentos = partida.julgamentos or {"jurado1": [], "jurado2": [], "jurado3": []}

    if len(julgamentos.get(jurado_key, [])) > 0:
        raise HTTPException(status_code=400, detail="Voce ja julgou esta partida")

    julgamentos[jurado_key].append(
        {
            "round": 1,
            "pontosAgrR1": data.pontos_agr_r1,
            "pontosAgrR2": data.pontos_agr_r2,
            "danoR1": None,
            "danoR2": None,
            "pontosDanoR1": None,
            "pontosDanoR2": None,
            "pontosR1": None,
            "pontosR2": None,
            "timestamp": datetime.utcnow().timestamp() * 1000,
        }
    )

    partida.julgamentos = julgamentos

    todos_julgaram = (
        len(julgamentos.get("jurado1", [])) == 1
        and len(julgamentos.get("jurado2", [])) == 1
        and len(julgamentos.get("jurado3", [])) == 1
    )

    if todos_julgaram and partida.status == "aguardando_agressividade":
        partida.status = "aguardando_dano"
        partida.jurado_responsavel_dano = data.jurado_id

    db.commit()
    db.refresh(partida)

    return {
        "id": partida.partida_id,
        "status": partida.status,
        "juradoResponsavelDano": partida.jurado_responsavel_dano,
        "julgamentos": partida.julgamentos,
    }


@router.post("/dano-consensual")
def definir_dano_consensual(data: DanoConsensual, db: Session = Depends(get_db)):
    partida = db.query(Partida).filter(Partida.partida_id == data.partida_id).first()
    if not partida:
        raise HTTPException(status_code=404, detail="Partida nao encontrada")

    if partida.status != "aguardando_dano":
        raise HTTPException(
            status_code=400,
            detail="Todos os jurados devem julgar a agressividade primeiro",
        )

    if partida.jurado_responsavel_dano != data.jurado_id:
        raise HTTPException(
            status_code=403,
            detail=f"Apenas o Jurado {partida.jurado_responsavel_dano} pode definir o dano",
        )

    pontos_dano = calcular_pontos_dano(data.dano_r1, data.dano_r2)

    partida.dano_consensual = {
        "danoR1": data.dano_r1,
        "danoR2": data.dano_r2,
        "pontosDanoR1": pontos_dano[0],
        "pontosDanoR2": pontos_dano[1],
        "definidoPor": f"Jurado {data.jurado_id}",
        "definidoEm": datetime.utcnow().timestamp() * 1000,
    }

    julgamentos = partida.julgamentos
    for jurado in ["jurado1", "jurado2", "jurado3"]:
        for j in julgamentos.get(jurado, []):
            j["danoR1"] = data.dano_r1
            j["danoR2"] = data.dano_r2
            j["pontosDanoR1"] = pontos_dano[0]
            j["pontosDanoR2"] = pontos_dano[1]

    partida.julgamentos = julgamentos

    total_agr_r1 = 0
    total_agr_r2 = 0
    for jurado in ["jurado1", "jurado2", "jurado3"]:
        for j in julgamentos.get(jurado, []):
            total_agr_r1 += j.get("pontosAgrR1", 0)
            total_agr_r2 += j.get("pontosAgrR2", 0)

    total_r1 = total_agr_r1 + pontos_dano[0]
    total_r2 = total_agr_r2 + pontos_dano[1]

    partida.resultado = {
        "robo1": partida.robo1,
        "robo2": partida.robo2,
        "pontosR1": total_r1,
        "pontosR2": total_r2,
        "vencedor": partida.robo1 if total_r1 > total_r2 else partida.robo2,
        "finalizadaEm": datetime.utcnow().timestamp() * 1000,
    }

    partida.status = "finalizada"
    partida.finished_at = datetime.utcnow()

    robo1 = db.query(Robo).filter(Robo.nome == partida.robo1).first()
    robo2 = db.query(Robo).filter(Robo.nome == partida.robo2).first()

    if robo1:
        robo1.pontos = (robo1.pontos or 0) + total_r1
    if robo2:
        robo2.pontos = (robo2.pontos or 0) + total_r2

    db.commit()
    db.refresh(partida)

    return {
        "id": partida.partida_id,
        "status": partida.status,
        "danoConsensual": partida.dano_consensual,
        "resultado": partida.resultado,
    }


@router.delete("/{partida_id}")
def delete_partida(partida_id: str, db: Session = Depends(get_db)):
    partida = db.query(Partida).filter(Partida.partida_id == partida_id).first()
    if not partida:
        raise HTTPException(status_code=404, detail="Partida nao encontrada")

    if partida.status == "finalizada" and partida.resultado:
        robo1 = db.query(Robo).filter(Robo.nome == partida.robo1).first()
        robo2 = db.query(Robo).filter(Robo.nome == partida.robo2).first()

        if robo1:
            robo1.pontos = max(
                0, (robo1.pontos or 0) - partida.resultado.get("pontosR1", 0)
            )
        if robo2:
            robo2.pontos = max(
                0, (robo2.pontos or 0) - partida.resultado.get("pontosR2", 0)
            )

    db.delete(partida)
    db.commit()

    return {"success": True, "message": "Partida excluida"}