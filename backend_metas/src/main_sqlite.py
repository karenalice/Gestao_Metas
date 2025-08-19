"""
Backend Flask para Sistema de Metas Internacionais - VERSÃO SQLITE
Alternativa ao PostgreSQL para evitar problemas de compilação
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import json
from datetime import datetime
import os
import sys

# Adicionar o diretório src ao path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from models.meta_sqlite import db_manager

app = Flask(__name__)

# Configurar CORS para permitir acesso local
CORS(app, origins=[
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    "http://127.0.0.1:8080",
    "http://localhost:8080",
    "null"  # Para arquivos file://
])

@app.route('/api/metas', methods=['POST'])
def salvar_meta():
    """
    Endpoint para salvar metas no SQLite
    """
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({
                'success': False,
                'error': 'Dados não fornecidos'
            }), 400
        
        print(f"📊 Dados recebidos: {json.dumps(data, indent=2, ensure_ascii=False)}")
        
        # Salvar no SQLite
        result = db_manager.save_meta(data)
        
        if result['success']:
            return jsonify({
                'success': True,
                'message': result['message'],
                'database': result['database'],
                'records_affected': result['records_affected'],
                'logs': db_manager.get_connection_logs()
            }), 200
        else:
            return jsonify({
                'success': False,
                'error': result['error'],
                'database': result['database'],
                'logs': db_manager.get_connection_logs()
            }), 500
            
    except Exception as e:
        print(f"❌ Erro no endpoint: {str(e)}")
        return jsonify({
            'success': False,
            'error': f'Erro interno do servidor: {str(e)}'
        }), 500

@app.route('/api/metas', methods=['GET'])
def listar_metas():
    """
    Endpoint para listar todas as metas
    """
    try:
        metas = db_manager.get_all_metas()
        return jsonify({
            'success': True,
            'metas': metas,
            'total': len(metas),
            'database': 'SQLite Local'
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/diagnostico', methods=['GET'])
def diagnostico():
    """
    Endpoint de diagnóstico do sistema
    """
    try:
        # Testar conexão
        connection_ok = db_manager.test_connection()
        
        return jsonify({
            'sistema': 'Sistema de Metas Internacionais - SQLite',
            'versao': '1.0.0',
            'database': {
                'tipo': 'SQLite',
                'status': 'conectado' if connection_ok else 'erro',
                'arquivo': db_manager.db_path
            },
            'logs': db_manager.get_connection_logs(),
            'timestamp': datetime.now().isoformat()
        }), 200
        
    except Exception as e:
        return jsonify({
            'error': str(e),
            'timestamp': datetime.now().isoformat()
        }), 500

@app.route('/health', methods=['GET'])
def health_check():
    """Health check do servidor"""
    return jsonify({
        'status': 'ok',
        'message': 'Backend SQLite funcionando',
        'timestamp': datetime.now().isoformat()
    }), 200

if __name__ == '__main__':
    print("=" * 50)
    print("🚀 SISTEMA DE METAS INTERNACIONAIS - SQLITE")
    print("=" * 50)
    print(f"📊 Database: SQLite Local")
    print(f"🌐 URL: http://localhost:5000")
    print(f"📁 Arquivo DB: {db_manager.db_path}")
    print("=" * 50)
    print("✅ Servidor iniciado com sucesso!")
    print("🔄 Aguardando requisições...")
    print("=" * 50)
    
    # Testar conexão na inicialização
    if db_manager.test_connection():
        print("✅ SQLite conectado e pronto!")
    else:
        print("❌ Erro na conexão SQLite!")
    
    print("=" * 50)
    
    app.run(
        host='0.0.0.0',
        port=5000,
        debug=True
    )

