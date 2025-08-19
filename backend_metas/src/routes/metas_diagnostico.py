"""
Rotas de Diagnóstico PostgreSQL
Endpoints para diagnóstico detalhado de conexão e resolução de problemas
"""

from flask import Blueprint, jsonify
from src.models.meta import db_manager
import subprocess
import os

diagnostico_bp = Blueprint('diagnostico', __name__)

@diagnostico_bp.route('/connection-status', methods=['GET'])
def connection_status():
    """
    Retorna status detalhado da conexão PostgreSQL
    GET /api/diagnostico/connection-status
    """
    try:
        status = db_manager.get_connection_status()
        
        # Adicionar informações do sistema
        status['system_info'] = {
            'python_version': subprocess.check_output(['python3', '--version']).decode().strip(),
            'current_time': db_manager.datetime.now().isoformat(),
            'working_directory': os.getcwd()
        }
        
        return jsonify({
            'success': True,
            'data': status
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Erro ao obter status: {str(e)}'
        }), 500

@diagnostico_bp.route('/diagnostic-report', methods=['GET'])
def diagnostic_report():
    """
    Gera relatório completo de diagnóstico
    GET /api/diagnostico/diagnostic-report
    """
    try:
        # Executar teste de conexão para gerar logs atualizados
        db_manager.test_connection()
        
        # Gerar relatório
        report = db_manager.get_diagnostic_report()
        
        return jsonify({
            'success': True,
            'data': report
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Erro ao gerar relatório: {str(e)}'
        }), 500

@diagnostico_bp.route('/test-network', methods=['GET'])
def test_network():
    """
    Testa apenas conectividade de rede
    GET /api/diagnostico/test-network
    """
    try:
        result = db_manager.test_network_connectivity()
        
        return jsonify({
            'success': result,
            'message': 'Conectividade de rede OK' if result else 'Falha na conectividade de rede',
            'logs': db_manager.connection_logs[-5:]  # Últimos 5 logs
        }), 200 if result else 500
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Erro no teste de rede: {str(e)}'
        }), 500

@diagnostico_bp.route('/solutions', methods=['GET'])
def get_solutions():
    """
    Retorna soluções disponíveis para resolver problemas de conexão
    GET /api/diagnostico/solutions
    """
    solutions = [
        {
            'id': 'network_config',
            'title': 'Configurar Rede (Recomendado)',
            'description': 'Configurar firewall e rede para acessar PostgreSQL remoto',
            'difficulty': 'medium',
            'time_estimate': '10-15 minutos',
            'steps': [
                {
                    'step': 1,
                    'title': 'Verificar PostgreSQL no servidor',
                    'command': 'Get-Service postgresql*',
                    'description': 'Verificar se PostgreSQL está rodando no servidor Windows'
                },
                {
                    'step': 2,
                    'title': 'Liberar firewall Windows',
                    'command': 'New-NetFirewallRule -DisplayName "PostgreSQL 5432" -Direction Inbound -Protocol TCP -LocalPort 5432 -Action Allow',
                    'description': 'Executar como Administrador no PowerShell'
                },
                {
                    'step': 3,
                    'title': 'Verificar configuração PostgreSQL',
                    'files': [
                        'C:\\Program Files\\PostgreSQL\\17\\data\\postgresql.conf',
                        'C:\\Program Files\\PostgreSQL\\17\\data\\pg_hba.conf'
                    ],
                    'description': 'Verificar se listen_addresses = \'*\' e linha host all all 0.0.0.0/0 md5'
                },
                {
                    'step': 4,
                    'title': 'Reiniciar PostgreSQL',
                    'command': 'Restart-Service postgresql-x64-17',
                    'description': 'Reiniciar serviço para aplicar configurações'
                },
                {
                    'step': 5,
                    'title': 'Testar conectividade',
                    'command': 'Test-NetConnection -ComputerName 192.168.171.158 -Port 5432',
                    'description': 'Verificar se porta está acessível'
                }
            ]
        },
        {
            'id': 'local_postgresql',
            'title': 'PostgreSQL Local',
            'description': 'Instalar PostgreSQL localmente no sandbox',
            'difficulty': 'easy',
            'time_estimate': '5-10 minutos',
            'steps': [
                {
                    'step': 1,
                    'title': 'Instalar PostgreSQL',
                    'command': 'sudo apt update && sudo apt install -y postgresql postgresql-contrib',
                    'description': 'Instalar PostgreSQL no Ubuntu'
                },
                {
                    'step': 2,
                    'title': 'Configurar usuário',
                    'command': 'sudo -u postgres psql -c "ALTER USER postgres PASSWORD \'Mudar@123\';"',
                    'description': 'Definir senha do usuário postgres'
                },
                {
                    'step': 3,
                    'title': 'Criar database',
                    'command': 'sudo -u postgres createdb metasinter',
                    'description': 'Criar database metasinter'
                },
                {
                    'step': 4,
                    'title': 'Criar tabela',
                    'description': 'Executar script SQL para criar tabela metas_internacionais'
                },
                {
                    'step': 5,
                    'title': 'Atualizar configuração',
                    'description': 'Alterar host de 192.168.171.158 para localhost no sistema'
                }
            ]
        },
        {
            'id': 'improved_fallback',
            'title': 'Sistema Melhorado (Atual)',
            'description': 'Usar sistema atual com logs detalhados e fallback robusto',
            'difficulty': 'easy',
            'time_estimate': '0 minutos (já implementado)',
            'steps': [
                {
                    'step': 1,
                    'title': 'Sistema já funcional',
                    'description': 'O sistema atual salva dados em JSON estruturado'
                },
                {
                    'step': 2,
                    'title': 'Logs detalhados',
                    'description': 'Feedback visual completo implementado'
                },
                {
                    'step': 3,
                    'title': 'Migração automática',
                    'description': 'Quando PostgreSQL estiver disponível, dados migram automaticamente'
                }
            ]
        }
    ]
    
    return jsonify({
        'success': True,
        'data': solutions
    }), 200

@diagnostico_bp.route('/execute-solution/<solution_id>', methods=['POST'])
def execute_solution(solution_id):
    """
    Executa uma solução específica
    POST /api/diagnostico/execute-solution/local_postgresql
    """
    try:
        if solution_id == 'local_postgresql':
            return execute_local_postgresql()
        elif solution_id == 'improved_fallback':
            return execute_improved_fallback()
        else:
            return jsonify({
                'success': False,
                'message': f'Solução {solution_id} não implementada para execução automática'
            }), 400
            
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Erro ao executar solução: {str(e)}'
        }), 500

def execute_local_postgresql():
    """Executa instalação do PostgreSQL local"""
    try:
        steps_completed = []
        
        # Passo 1: Instalar PostgreSQL
        db_manager.log_connection_step(
            "LOCAL_INSTALL", 
            "info", 
            "Iniciando instalação PostgreSQL local"
        )
        
        result = subprocess.run([
            'sudo', 'apt', 'update'
        ], capture_output=True, text=True, timeout=60)
        
        if result.returncode == 0:
            steps_completed.append("Atualização de pacotes concluída")
        
        result = subprocess.run([
            'sudo', 'apt', 'install', '-y', 'postgresql', 'postgresql-contrib'
        ], capture_output=True, text=True, timeout=300)
        
        if result.returncode == 0:
            steps_completed.append("PostgreSQL instalado com sucesso")
            
            # Passo 2: Configurar usuário
            result = subprocess.run([
                'sudo', '-u', 'postgres', 'psql', '-c', 
                "ALTER USER postgres PASSWORD 'Mudar@123';"
            ], capture_output=True, text=True, timeout=30)
            
            if result.returncode == 0:
                steps_completed.append("Senha do usuário postgres configurada")
                
                # Passo 3: Criar database
                result = subprocess.run([
                    'sudo', '-u', 'postgres', 'createdb', 'metasinter'
                ], capture_output=True, text=True, timeout=30)
                
                if result.returncode == 0:
                    steps_completed.append("Database metasinter criada")
                    
                    return jsonify({
                        'success': True,
                        'message': 'PostgreSQL local instalado com sucesso',
                        'steps_completed': steps_completed,
                        'next_steps': [
                            'Criar tabela metas_internacionais',
                            'Atualizar configuração do sistema para localhost',
                            'Testar conexão local'
                        ]
                    }), 200
        
        return jsonify({
            'success': False,
            'message': 'Falha na instalação do PostgreSQL',
            'steps_completed': steps_completed
        }), 500
        
    except subprocess.TimeoutExpired:
        return jsonify({
            'success': False,
            'message': 'Timeout na instalação do PostgreSQL'
        }), 500
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Erro na instalação: {str(e)}'
        }), 500

def execute_improved_fallback():
    """Ativa sistema melhorado com fallback"""
    try:
        # Sistema já está implementado, apenas confirmar status
        db_manager.log_connection_step(
            "FALLBACK_SYSTEM", 
            "success", 
            "Sistema de fallback melhorado ativado"
        )
        
        return jsonify({
            'success': True,
            'message': 'Sistema de fallback melhorado já está ativo',
            'features': [
                'Salvamento em JSON estruturado',
                'Feedback visual detalhado',
                'Logs de diagnóstico completos',
                'Migração automática futura',
                'Interface de usuário otimizada'
            ]
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Erro ao ativar fallback: {str(e)}'
        }), 500

