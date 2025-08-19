"""
Modelo de dados para Metas Internacionais - VERSÃO SQLITE
Alternativa ao PostgreSQL para evitar problemas de compilação
Salva dados localmente em arquivo SQLite
"""

from sqlalchemy import create_engine, Column, String, Integer, Date, Numeric, Text, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from sqlalchemy.sql import func
from datetime import datetime
import os
import json
import traceback

Base = declarative_base()

class MetaInternacional(Base):
    """
    Modelo para a tabela metas_internacionais (SQLite)
    """
    __tablename__ = 'metas_internacionais'
    
    # Campos obrigatórios (chave primária composta)
    companhia = Column(String, primary_key=True, nullable=False)
    metodo_medicao = Column(String, primary_key=True, nullable=False)
    periodicidade = Column(String, primary_key=True, nullable=False)
    ano_meta = Column(Integer, primary_key=True, nullable=False)
    data_atualizacao = Column(Date, primary_key=True, nullable=False)
    mes = Column(String, primary_key=True, nullable=True)
    
    # Campos opcionais
    valor = Column(Numeric, nullable=True)
    observacao = Column(Text, nullable=True)
    
    # Campo automático
    data_modificacao = Column(DateTime, nullable=False, default=func.now())
    
    def __repr__(self):
        return f"<MetaInternacional(companhia='{self.companhia}', metodo='{self.metodo_medicao}', ano={self.ano_meta})>"
    
    def to_dict(self):
        """Converte o objeto para dicionário para serialização JSON"""
        return {
            'companhia': self.companhia,
            'metodo_medicao': self.metodo_medicao,
            'periodicidade': self.periodicidade,
            'ano_meta': self.ano_meta,
            'data_atualizacao': self.data_atualizacao.isoformat() if self.data_atualizacao else None,
            'mes': self.mes,
            'valor': float(self.valor) if self.valor else None,
            'observacao': self.observacao,
            'data_modificacao': self.data_modificacao.isoformat() if self.data_modificacao else None
        }

class DatabaseManager:
    """
    Gerenciador de conexão com SQLite
    Alternativa simples ao PostgreSQL
    """
    
    def __init__(self):
        # Configuração SQLite
        self.db_path = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'metas.db')
        os.makedirs(os.path.dirname(self.db_path), exist_ok=True)
        
        self.database_url = f"sqlite:///{self.db_path}"
        self.engine = None
        self.Session = None
        self.connection_logs = []
    
    def log_connection_step(self, step, level, message, details=None):
        """Log das etapas de conexão"""
        log_entry = {
            'timestamp': datetime.now().isoformat(),
            'step': step,
            'level': level,
            'message': message,
            'details': details
        }
        self.connection_logs.append(log_entry)
        print(f"[{level.upper()}] {step}: {message}")
        if details:
            print(f"    Detalhes: {details}")
    
    def test_connection(self):
        """Testa a conexão com SQLite"""
        try:
            self.log_connection_step(
                "SQLITE_INIT", 
                "info", 
                "Inicializando banco SQLite local",
                f"Arquivo: {self.db_path}"
            )
            
            self.engine = create_engine(
                self.database_url,
                echo=False
            )
            
            # Criar tabelas se não existirem
            Base.metadata.create_all(self.engine)
            
            self.Session = sessionmaker(bind=self.engine)
            
            # Testar conexão
            session = self.Session()
            session.execute("SELECT 1")
            session.close()
            
            self.log_connection_step(
                "SQLITE_SUCCESS", 
                "info", 
                "SQLite conectado com sucesso!",
                f"Banco criado em: {self.db_path}"
            )
            
            return True
            
        except Exception as e:
            self.log_connection_step(
                "SQLITE_ERROR", 
                "error", 
                f"Erro ao conectar SQLite: {str(e)}",
                traceback.format_exc()
            )
            return False
    
    def save_meta(self, data):
        """
        Salva uma meta no banco SQLite
        """
        try:
            if not self.test_connection():
                raise Exception("Falha na conexão com SQLite")
            
            session = self.Session()
            
            # Converter data string para objeto Date
            if isinstance(data.get('data_atualizacao'), str):
                data['data_atualizacao'] = datetime.strptime(data['data_atualizacao'], '%Y-%m-%d').date()
            
            # Criar nova meta
            nova_meta = MetaInternacional(**data)
            
            # Verificar se já existe (chave primária composta)
            existing = session.query(MetaInternacional).filter_by(
                companhia=data['companhia'],
                metodo_medicao=data['metodo_medicao'],
                periodicidade=data['periodicidade'],
                ano_meta=data['ano_meta'],
                data_atualizacao=data['data_atualizacao'],
                mes=data.get('mes')
            ).first()
            
            if existing:
                # Atualizar registro existente
                for key, value in data.items():
                    if hasattr(existing, key):
                        setattr(existing, key, value)
                existing.data_modificacao = datetime.now()
                self.log_connection_step("UPDATE", "info", "Meta atualizada no SQLite")
            else:
                # Inserir novo registro
                session.add(nova_meta)
                self.log_connection_step("INSERT", "info", "Nova meta inserida no SQLite")
            
            session.commit()
            session.close()
            
            return {
                'success': True,
                'message': 'Meta salva com sucesso no SQLite!',
                'database': 'SQLite Local',
                'records_affected': 1
            }
            
        except Exception as e:
            self.log_connection_step(
                "SAVE_ERROR", 
                "error", 
                f"Erro ao salvar meta: {str(e)}",
                traceback.format_exc()
            )
            
            if 'session' in locals():
                session.rollback()
                session.close()
            
            return {
                'success': False,
                'error': str(e),
                'database': 'SQLite Local'
            }
    
    def get_connection_logs(self):
        """Retorna os logs de conexão"""
        return self.connection_logs
    
    def get_all_metas(self):
        """Retorna todas as metas salvas"""
        try:
            if not self.test_connection():
                return []
            
            session = self.Session()
            metas = session.query(MetaInternacional).all()
            result = [meta.to_dict() for meta in metas]
            session.close()
            
            return result
            
        except Exception as e:
            self.log_connection_step(
                "QUERY_ERROR", 
                "error", 
                f"Erro ao consultar metas: {str(e)}"
            )
            return []

# Instância global do gerenciador
db_manager = DatabaseManager()

