from sqlalchemy import Column, Integer, String, Float, DateTime, Text, JSON, Boolean
from datetime import datetime
from .database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False)
    name = Column(String(100), nullable=False)
    jurado_id = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class Competicao(Base):
    __tablename__ = "competicao"

    id = Column(Integer, primary_key=True, index=True)
    nome = Column(String(200), nullable=True)
    local = Column(String(200), nullable=True)
    data = Column(String(20), nullable=True)
    descricao = Column(Text, nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class Robo(Base):
    __tablename__ = "robos"

    id = Column(Integer, primary_key=True, index=True)
    nome = Column(String(100), unique=True, index=True, nullable=False)
    equipe = Column(String(100), nullable=True)
    classe = Column(String(50), nullable=True)
    peso = Column(Integer, nullable=True)
    descricao = Column(Text, nullable=True)
    foto_base64 = Column(Text, nullable=True)
    pontos = Column(Float, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class Partida(Base):
    __tablename__ = "partidas"

    id = Column(Integer, primary_key=True, index=True)
    partida_id = Column(String(10), unique=True, index=True)
    robo1 = Column(String(100), nullable=False)
    robo2 = Column(String(100), nullable=False)
    status = Column(String(50), default="aguardando_agressividade")
    dano_consensual = Column(JSON, nullable=True)
    jurado_responsavel_dano = Column(Integer, nullable=True)
    julgamentos = Column(
        JSON, default=lambda: {"jurado1": [], "jurado2": [], "jurado3": []}
    )
    resultado = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    finished_at = Column(DateTime, nullable=True)


class Relatorio(Base):
    __tablename__ = "relatorios"

    id = Column(Integer, primary_key=True, index=True)
    robo = Column(String(100), nullable=False)
    tipo = Column(String(50), nullable=False)
    resultados = Column(JSON, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)