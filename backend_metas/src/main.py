import os
import sys
# DON'T CHANGE THIS !!!
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from flask import Flask, send_from_directory
from flask_cors import CORS
from src.models.meta import db_manager
from src.routes.metas import metas_bp
from src.routes.metas_diagnostico import diagnostico_bp

app = Flask(__name__, static_folder=os.path.join(os.path.dirname(__file__), 'static'))
app.config['SECRET_KEY'] = 'asdf#FGSgvasgf$5$WGT'

# Habilitar CORS para todas as rotas
CORS(app, origins="*")

# Registrar blueprints
app.register_blueprint(metas_bp, url_prefix='/api')
app.register_blueprint(diagnostico_bp, url_prefix='/api/diagnostico')

# Inicializar conexão com PostgreSQL na inicialização
def initialize_database():
    """Inicializa a conexão com o banco PostgreSQL ou usa fallback"""
    try:
        print("🔄 [INIT] Iniciando sistema de metas internacionais...")
        
        if db_manager.connect() and db_manager.test_connection():
            print("✅ [INIT] Conexão com PostgreSQL estabelecida com sucesso")
            return "postgresql"
        else:
            raise Exception("PostgreSQL não acessível")
    except Exception as e:
        print(f"⚠️  [INIT] PostgreSQL não disponível: {str(e)}")
        print("🔄 [INIT] Usando modo fallback (arquivo JSON)")
        
        # Registrar blueprint fallback
        from src.routes.metas_fallback import metas_fallback_bp
        app.register_blueprint(metas_fallback_bp, url_prefix='/api/fallback')
        
        return "json_fallback"

@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve(path):
    static_folder_path = app.static_folder
    if static_folder_path is None:
            return "Static folder not configured", 404

    if path != "" and os.path.exists(os.path.join(static_folder_path, path)):
        return send_from_directory(static_folder_path, path)
    else:
        index_path = os.path.join(static_folder_path, 'index.html')
        if os.path.exists(index_path):
            return send_from_directory(static_folder_path, 'index.html')
        else:
            return "index.html not found", 404

@app.route('/health', methods=['GET'])
def health_check():
    """Endpoint de health check com diagnóstico"""
    try:
        db_status = 'connected' if db_manager.test_connection() else 'disconnected'
        mode = 'postgresql'
    except:
        db_status = 'disconnected'
        mode = 'json_fallback'
        
    return {
        'status': 'healthy',
        'database': db_status,
        'mode': mode,
        'diagnostic_available': True,
        'endpoints': {
            'diagnostic_report': '/api/diagnostico/diagnostic-report',
            'connection_status': '/api/diagnostico/connection-status',
            'solutions': '/api/diagnostico/solutions'
        }
    }

if __name__ == '__main__':
    # Inicializar banco na primeira execução
    database_mode = initialize_database()
    
    # Configurar porta
    import os
    port = int(os.environ.get('PORT', 5000))
    
    print("🚀 [INIT] Iniciando servidor Flask...")
    print(f"📊 [INIT] API de Metas Internacionais disponível na porta {port}:")
    print("   - GET  /health")
    print("   - GET  /api/test-connection")
    print("   - POST /api/metas")
    print("   - GET  /api/metas")
    print("   - DELETE /api/metas/<companhia>/<ano>")
    print("   - GET  /api/diagnostico/diagnostic-report")
    print("   - GET  /api/diagnostico/connection-status")
    print("   - GET  /api/diagnostico/solutions")
    print("   - POST /api/diagnostico/execute-solution/<solution_id>")
    
    if database_mode == "json_fallback":
        print("   - POST /api/fallback/metas (modo fallback)")
        print("   - GET  /api/fallback/metas (modo fallback)")
        print("🔧 [INIT] Para resolver conexão PostgreSQL, acesse: /api/diagnostico/solutions")
    
    app.run(host='0.0.0.0', port=port, debug=True)

