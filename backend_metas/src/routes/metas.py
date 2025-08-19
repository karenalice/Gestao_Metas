"""
Rotas da API para Metas Internacionais
Endpoints para CRUD de metas no banco PostgreSQL
"""

from flask import Blueprint, request, jsonify
from datetime import datetime, date
from decimal import Decimal
from src.models.meta import MetaInternacional, db_manager

metas_bp = Blueprint('metas', __name__)

@metas_bp.route('/test-connection', methods=['GET'])
def test_connection():
    """
    Testa a conexão com o banco de dados
    GET /api/test-connection
    """
    try:
        if db_manager.test_connection():
            return jsonify({
                'success': True,
                'message': 'Conexão com banco estabelecida com sucesso'
            }), 200
        else:
            return jsonify({
                'success': False,
                'message': 'Falha na conexão com o banco'
            }), 500
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Erro ao testar conexão: {str(e)}'
        }), 500

@metas_bp.route('/metas', methods=['POST'])
def salvar_meta():
    """
    Salva uma nova meta no banco de dados com logs detalhados
    POST /api/metas
    
    Body JSON esperado:
    {
        "companhia": "G3",
        "metodo_medicao": "venda",
        "periodicidade": "mensal", 
        "ano_meta": 2025,
        "data_atualizacao": "2025-08-18",
        "valores": [
            {
                "mes": "01",
                "valor": 85000.00,
                "observacao": "Meta janeiro"
            }
        ]
    }
    """
    try:
        print("🔄 [METAS API] Iniciando processo de salvamento...")
        data = request.get_json()
        print(f"📊 [METAS API] Dados recebidos: {data}")
        
        # Validação dos dados obrigatórios
        required_fields = ['companhia', 'metodo_medicao', 'periodicidade', 'ano_meta', 'data_atualizacao']
        for field in required_fields:
            if field not in data or not data[field]:
                print(f"❌ [METAS API] Campo obrigatório ausente: {field}")
                return jsonify({
                    'success': False,
                    'message': f'Campo obrigatório ausente: {field}'
                }), 400
        
        # Validação dos valores
        if 'valores' not in data or not data['valores']:
            print("❌ [METAS API] Nenhum valor informado")
            return jsonify({
                'success': False,
                'message': 'Pelo menos um valor deve ser informado'
            }), 400
        
        print("🔄 [METAS API] Tentando obter sessão do banco...")
        session = db_manager.get_session()
        print("✅ [METAS API] Sessão do banco obtida com sucesso!")
        
        try:
            # Converter data de string para objeto date
            data_atualizacao = datetime.strptime(data['data_atualizacao'], '%Y-%m-%d').date()
            print(f"📅 [METAS API] Data convertida: {data_atualizacao}")
            
            metas_salvas = []
            
            # Processar cada valor/mês
            print(f"🔄 [METAS API] Processando {len(data['valores'])} valor(es)...")
            for i, valor_data in enumerate(data['valores']):
                print(f"📝 [METAS API] Processando valor {i+1}: {valor_data}")
                
                if 'mes' not in valor_data or 'valor' not in valor_data:
                    print(f"⚠️ [METAS API] Valor {i+1} incompleto, pulando...")
                    continue
                
                # Verificar se já existe uma meta com essas chaves
                print(f"🔍 [METAS API] Verificando se meta já existe para mês {valor_data['mes']}...")
                meta_existente = session.query(MetaInternacional).filter_by(
                    companhia=data['companhia'],
                    metodo_medicao=data['metodo_medicao'],
                    periodicidade=data['periodicidade'],
                    ano_meta=data['ano_meta'],
                    data_atualizacao=data_atualizacao,
                    mes=valor_data['mes']
                ).first()
                
                if meta_existente:
                    # Atualizar meta existente
                    print(f"🔄 [METAS API] Atualizando meta existente para mês {valor_data['mes']}")
                    meta_existente.valor = Decimal(str(valor_data['valor']))
                    meta_existente.observacao = valor_data.get('observacao', '')
                    meta_existente.data_modificacao = datetime.now()
                    metas_salvas.append(meta_existente)
                else:
                    # Criar nova meta
                    print(f"➕ [METAS API] Criando nova meta para mês {valor_data['mes']}")
                    nova_meta = MetaInternacional(
                        companhia=data['companhia'],
                        metodo_medicao=data['metodo_medicao'],
                        periodicidade=data['periodicidade'],
                        ano_meta=data['ano_meta'],
                        data_atualizacao=data_atualizacao,
                        mes=valor_data['mes'],
                        valor=Decimal(str(valor_data['valor'])),
                        observacao=valor_data.get('observacao', ''),
                        data_modificacao=datetime.now()
                    )
                    session.add(nova_meta)
                    metas_salvas.append(nova_meta)
            
            # Commit das alterações
            print(f"💾 [METAS API] Salvando {len(metas_salvas)} meta(s) no banco...")
            session.commit()
            print("✅ [METAS API] Commit realizado com sucesso!")
            
            return jsonify({
                'success': True,
                'message': f'{len(metas_salvas)} meta(s) salva(s) com sucesso no PostgreSQL',
                'data': {
                    'companhia': data['companhia'],
                    'metodo_medicao': data['metodo_medicao'],
                    'periodicidade': data['periodicidade'],
                    'ano_meta': data['ano_meta'],
                    'total_registros': len(metas_salvas),
                    'database': 'PostgreSQL'
                }
            }), 201
            
        except Exception as e:
            print(f"❌ [METAS API] Erro durante transação: {str(e)}")
            session.rollback()
            raise e
        finally:
            session.close()
            print("🔒 [METAS API] Sessão do banco fechada")
            
    except Exception as e:
        print(f"❌ [METAS API] Erro geral: {str(e)}")
        return jsonify({
            'success': False,
            'message': f'Erro ao salvar meta no PostgreSQL: {str(e)}'
        }), 500

@metas_bp.route('/metas', methods=['GET'])
def listar_metas():
    """
    Lista metas com filtros opcionais
    GET /api/metas?companhia=G3&ano=2025
    """
    try:
        session = db_manager.get_session()
        
        try:
            query = session.query(MetaInternacional)
            
            # Aplicar filtros se fornecidos
            if request.args.get('companhia'):
                query = query.filter(MetaInternacional.companhia == request.args.get('companhia'))
            
            if request.args.get('ano_meta'):
                query = query.filter(MetaInternacional.ano_meta == int(request.args.get('ano_meta')))
            
            if request.args.get('metodo_medicao'):
                query = query.filter(MetaInternacional.metodo_medicao == request.args.get('metodo_medicao'))
            
            if request.args.get('periodicidade'):
                query = query.filter(MetaInternacional.periodicidade == request.args.get('periodicidade'))
            
            metas = query.all()
            
            return jsonify({
                'success': True,
                'data': [meta.to_dict() for meta in metas],
                'total': len(metas)
            }), 200
            
        finally:
            session.close()
            
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Erro ao listar metas: {str(e)}'
        }), 500

@metas_bp.route('/metas/<companhia>/<int:ano_meta>', methods=['DELETE'])
def deletar_metas(companhia, ano_meta):
    """
    Deleta metas de uma companhia e ano específicos
    DELETE /api/metas/G3/2025
    """
    try:
        session = db_manager.get_session()
        
        try:
            # Buscar metas para deletar
            metas = session.query(MetaInternacional).filter_by(
                companhia=companhia,
                ano_meta=ano_meta
            ).all()
            
            if not metas:
                return jsonify({
                    'success': False,
                    'message': 'Nenhuma meta encontrada para deletar'
                }), 404
            
            # Deletar metas
            count = len(metas)
            for meta in metas:
                session.delete(meta)
            
            session.commit()
            
            return jsonify({
                'success': True,
                'message': f'{count} meta(s) deletada(s) com sucesso'
            }), 200
            
        except Exception as e:
            session.rollback()
            raise e
        finally:
            session.close()
            
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Erro ao deletar metas: {str(e)}'
        }), 500

