from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime


class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    success: bool
    token: str
    user: Dict[str, Any]


class UserBase(BaseModel):
    username: str
    role: str
    name: str
    jurado_id: Optional[int] = None


class CompeticaoBase(BaseModel):
    nome: Optional[str] = ""
    local: Optional[str] = ""
    data: Optional[str] = ""
    descricao: Optional[str] = ""


class CompeticaoResponse(CompeticaoBase):
    id: int

    class Config:
        from_attributes = True


class RoboBase(BaseModel):
    nome: str
    equipe: Optional[str] = ""
    classe: Optional[str] = ""
    peso: Optional[int] = 0
    descricao: Optional[str] = ""
    foto_base64: Optional[str] = None


class RoboCreate(RoboBase):
    pass


class RoboUpdate(BaseModel):
    equipe: Optional[str] = None
    classe: Optional[str] = None
    peso: Optional[int] = None
    descricao: Optional[str] = None
    foto_base64: Optional[str] = None
    pontos: Optional[float] = None


class RoboResponse(RoboBase):
    id: int
    pontos: float
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class PartidaCreate(BaseModel):
    robo1: str
    robo2: str


class JulgamentoAgressividade(BaseModel):
    partida_id: str
    jurado_id: int
    pontos_agr_r1: float
    pontos_agr_r2: float


class DanoConsensual(BaseModel):
    partida_id: str
    jurado_id: int
    dano_r1: str
    dano_r2: str


class PartidaResponse(BaseModel):
    id: int
    partida_id: str
    robo1: str
    robo2: str
    status: str
    dano_consensual: Optional[Dict[str, Any]] = None
    jurado_responsavel_dano: Optional[int] = None
    julgamentos: Dict[str, List[Any]]
    resultado: Optional[Dict[str, Any]] = None
    created_at: datetime
    finished_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class RelatorioCreate(BaseModel):
    robo: str
    tipo: str
    resultados: List[Dict[str, Any]]


class RelatorioResponse(BaseModel):
    id: int
    robo: str
    tipo: str
    resultados: List[Dict[str, Any]]
    created_at: datetime

    class Config:
        from_attributes = True