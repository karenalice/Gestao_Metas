"""
Modelo de dados para Metas Internacionais com Diagnóstico Completo
Conecta com a tabela public.metas_internacionais no PostgreSQL
Inclui sistema de logs detalhados para diagnóstico de conexão
"""

from sqlalchemy import create_engine, Column, String, Integer, Date, Numeric, Text, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from sqlalchemy.sql import func
from datetime import datetime
import socket
import time
import traceback

Base = declarative_base()

class MetaInternacional(Base):
    """
    Modelo para a tabela metas_internacionais
    
    Representa uma meta internacional com todos os campos necessários
    para armazenar dados de companhia, método, periodicidade e valores.
    """
    __tablename__ = 'metas_internacionais'
    __table_args__ = {'schema': 'public'}
    
    # Campos obrigatórios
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
    Gerenciador de conexão com o banco PostgreSQL
    Inclui sistema completo de diagnóstico e logs detalhados
    """
    
    def __init__(self):
        # Configuração da conexão PostgreSQL
        self.host = "192.168.171.158"
        self.port = 5432
        self.database = "metasinter"
        self.user = "postgres"
        self.password = "Mudar@123"
        
        self.database_url = (
            f"postgresql+psycopg2://{self.user}:{self.password.replace('@', '%40')}@{self.host}:{self.port}/{self.database}"
            "?client_encoding=utf8&sslmode=disable"
        )
        self.engine = None
        self.Session = None
        self.last_connection_test = None
        self.connection_logs = []
        
    def log_connection_step(self, step, status, message, details=None):
        """Registra cada etapa do processo de conexão"""
        log_entry = {
            'timestamp': datetime.now().isoformat(),
            'step': step,
            'status': status,  # 'success', 'error', 'warning', 'info'
            'message': message,
            'details': details
        }
        self.connection_logs.append(log_entry)
        
        # Imprimir log no console
        status_icon = {
            'success': '✅',
            'error': '❌',
            'warning': '⚠️',
            'info': '🔄'
        }.get(status, '📝')
        
        print(f"{status_icon} [DB] {step}: {message}")
        if details:
            print(f"    Detalhes: {details}")
    
    def test_network_connectivity(self):
        """Testa conectividade de rede básica"""
        self.log_connection_step(
            "NETWORK_TEST", 
            "info", 
            f"Testando conectividade TCP para {self.host}:{self.port}"
        )
        
        try:
            sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            sock.settimeout(10)
            
            start_time = time.time()
            result = sock.connect_ex((self.host, self.port))
            end_time = time.time()
            
            sock.close()
            
            if result == 0:
                response_time = (end_time - start_time) * 1000
                self.log_connection_step(
                    "NETWORK_TEST", 
                    "success", 
                    "Conectividade TCP estabelecida",
                    f"Tempo de resposta: {response_time:.2f}ms"
                )
                return True
            else:
                self.log_connection_step(
                    "NETWORK_TEST", 
                    "error", 
                    f"Falha na conexão TCP (código: {result})",
                    "Possíveis causas: Firewall, PostgreSQL não rodando, configuração listen_addresses"
                )
                return False
                
        except socket.timeout:
            self.log_connection_step(
                "NETWORK_TEST", 
                "error", 
                "Timeout na conexão TCP (>10s)",
                "Possível causa: Firewall ou rede lenta"
            )
            return False
        except Exception as e:
            self.log_connection_step(
                "NETWORK_TEST", 
                "error", 
                f"Erro na conexão TCP: {str(e)}",
                f"Tipo: {type(e).__name__}"
            )
            return False
    
    def connect(self):
        """Estabelece conexão com o banco de dados com logs detalhados"""
        self.connection_logs = []  # Limpar logs anteriores
        
        self.log_connection_step(
            "CONNECTION_START", 
            "info", 
            "Iniciando processo de conexão PostgreSQL"
        )
        
        # Teste de conectividade de rede primeiro
        if not self.test_network_connectivity():
            self.log_connection_step(
                "CONNECTION_FAILED", 
                "error", 
                "Falha na conectividade de rede - abortando conexão PostgreSQL"
            )
            return False
        
        try:
            self.log_connection_step(
                "ENGINE_CREATE", 
                "info", 
                "Criando engine SQLAlchemy",
                f"URL: postgresql://{self.user}:***@{self.host}:{self.port}/{self.database}"
            )
            
            self.engine = create_engine(
                self.database_url,
                echo=False,
                pool_pre_ping=True,
                pool_recycle=300,
                connect_args={
                    "connect_timeout": 10,
                    "application_name": "metas_internacionais_app"
                }
            )
            
            self.log_connection_step(
                "ENGINE_CREATE", 
                "success", 
                "Engine SQLAlchemy criada com sucesso"
            )
            
            self.log_connection_step(
                "SESSION_CREATE", 
                "info", 
                "Criando sessionmaker"
            )
            
            self.Session = sessionmaker(bind=self.engine)
            
            self.log_connection_step(
                "SESSION_CREATE", 
                "success", 
                "Sessionmaker criada com sucesso"
            )
            
            self.log_connection_step(
                "CONNECTION_SUCCESS", 
                "success", 
                "Conexão PostgreSQL estabelecida com sucesso!"
            )
            
            return True
            
        except Exception as e:
            error_details = {
                'error_type': type(e).__name__,
                'error_message': str(e),
                'traceback': traceback.format_exc()
            }
            
            self.log_connection_step(
                "CONNECTION_ERROR", 
                "error", 
                f"Erro ao conectar com PostgreSQL: {str(e)}",
                error_details
            )
            
            return False
    
    def get_session(self):
        """Retorna uma nova sessão do banco"""
        if self.Session is None:
            self.log_connection_step(
                "SESSION_REQUEST", 
                "warning", 
                "Sessão solicitada mas conexão não estabelecida - tentando conectar"
            )
            if not self.connect():
                raise Exception("Não foi possível conectar com o banco de dados")
        
        self.log_connection_step(
            "SESSION_REQUEST", 
            "success", 
            "Nova sessão criada com sucesso"
        )
        return self.Session()
    
    def test_connection(self):
        """Testa a conexão com o banco com logs detalhados"""
        self.log_connection_step(
            "CONNECTION_TEST", 
            "info", 
            "Iniciando teste de conexão PostgreSQL"
        )
        
        try:
            from sqlalchemy import text
            
            self.log_connection_step(
                "SESSION_GET", 
                "info", 
                "Obtendo sessão para teste"
            )
            
            session = self.get_session()
            
            self.log_connection_step(
                "BASIC_QUERY", 
                "info", 
                "Executando query básica (SELECT 1)"
            )
            
            # Teste básico de conectividade
            result = session.execute(text("SELECT 1 as test"))
            test_value = result.fetchone()[0]
            
            self.log_connection_step(
                "BASIC_QUERY", 
                "success", 
                f"Query básica executada com sucesso (resultado: {test_value})"
            )
            
            self.log_connection_step(
                "TABLE_ACCESS", 
                "info", 
                "Testando acesso à tabela metas_internacionais"
            )
            
            # Teste de acesso à tabela específica
            result = session.execute(text("SELECT COUNT(*) FROM public.metas_internacionais"))
            count = result.fetchone()[0]
            
            self.log_connection_step(
                "TABLE_ACCESS", 
                "success", 
                f"Acesso à tabela bem-sucedido ({count} registros encontrados)"
            )
            
            # Teste de estrutura da tabela
            self.log_connection_step(
                "TABLE_STRUCTURE", 
                "info", 
                "Verificando estrutura da tabela"
            )
            
            result = session.execute(text("""
                SELECT column_name, data_type, is_nullable 
                FROM information_schema.columns 
                WHERE table_schema = 'public' 
                AND table_name = 'metas_internacionais'
                ORDER BY ordinal_position
            """))
            columns = result.fetchall()
            
            column_info = [f"{col[0]}:{col[1]}({'NULL' if col[2] == 'YES' else 'NOT NULL'})" for col in columns]
            
            self.log_connection_step(
                "TABLE_STRUCTURE", 
                "success", 
                f"Estrutura da tabela verificada ({len(columns)} colunas)",
                column_info
            )
            
            session.close()
            
            self.log_connection_step(
                "CONNECTION_TEST", 
                "success", 
                "Teste de conexão PostgreSQL concluído com sucesso!"
            )
            
            self.last_connection_test = {
                'timestamp': datetime.now().isoformat(),
                'status': 'success',
                'records_count': count,
                'columns_count': len(columns)
            }
            
            return True
            
        except Exception as e:
            error_details = {
                'error_type': type(e).__name__,
                'error_message': str(e),
                'traceback': traceback.format_exc()
            }
            
            self.log_connection_step(
                "CONNECTION_TEST", 
                "error", 
                f"Erro no teste de conexão: {str(e)}",
                error_details
            )
            
            self.last_connection_test = {
                'timestamp': datetime.now().isoformat(),
                'status': 'error',
                'error': str(e)
            }
            
            return False
    
    def get_connection_status(self):
        """Retorna status detalhado da conexão"""
        return {
            'host': self.host,
            'port': self.port,
            'database': self.database,
            'user': self.user,
            'last_test': self.last_connection_test,
            'logs': self.connection_logs[-10:],  # Últimos 10 logs
            'total_logs': len(self.connection_logs)
        }
    
    def get_diagnostic_report(self):
        """Gera relatório completo de diagnóstico"""
        return {
            'timestamp': datetime.now().isoformat(),
            'connection_config': {
                'host': self.host,
                'port': self.port,
                'database': self.database,
                'user': self.user
            },
            'last_connection_test': self.last_connection_test,
            'connection_logs': self.connection_logs,
            'recommendations': self._get_recommendations()
        }
    
    def _get_recommendations(self):
        """Gera recomendações baseadas nos logs"""
        recommendations = []
        
        # Analisar logs para gerar recomendações
        network_errors = [log for log in self.connection_logs if log['step'] == 'NETWORK_TEST' and log['status'] == 'error']
        
        if network_errors:
            recommendations.append({
                'priority': 'high',
                'category': 'network',
                'title': 'Problema de conectividade de rede',
                'description': 'Não foi possível estabelecer conexão TCP com o servidor PostgreSQL',
                'actions': [
                    'Verificar se PostgreSQL está rodando no servidor',
                    'Liberar porta 5432 no firewall',
                    'Verificar configuração listen_addresses no postgresql.conf',
                    'Testar conectividade com: telnet 192.168.171.158 5432'
                ]
            })
        
        connection_errors = [log for log in self.connection_logs if log['step'] == 'CONNECTION_ERROR' and log['status'] == 'error']
        
        if connection_errors and not network_errors:
            recommendations.append({
                'priority': 'medium',
                'category': 'authentication',
                'title': 'Problema de autenticação ou configuração',
                'description': 'Conexão TCP estabelecida mas falha na autenticação PostgreSQL',
                'actions': [
                    'Verificar credenciais (usuário/senha)',
                    'Verificar configuração pg_hba.conf',
                    'Verificar se database "metasinter" existe',
                    'Verificar logs do PostgreSQL no servidor'
                ]
            })
        
        if not self.connection_logs:
            recommendations.append({
                'priority': 'low',
                'category': 'info',
                'title': 'Nenhum teste de conexão realizado',
                'description': 'Execute um teste de conexão para obter diagnóstico detalhado',
                'actions': [
                    'Chamar endpoint /api/test-connection',
                    'Verificar logs do sistema'
                ]
            })
        
        return recommendations

# Instância global do gerenciador
db_manager = DatabaseManager()

