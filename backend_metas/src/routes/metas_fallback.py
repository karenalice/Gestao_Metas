"""
Rotas da API para Metas Internacionais - Versão Fallback
Salva em arquivo JSON quando PostgreSQL não está disponível
"""

from flask import Blueprint, request, jsonify
from datetime import datetime, date
import json
import os
from pathlib import Path

metas_fallback_bp = Blueprint('metas_fallback', __name__)

# Diretório para salvar os dados
DATA_DIR = Path(__file__).parent.parent.parent / 'data'
DATA_DIR.mkdir(exist_ok=True)
METAS_FILE = DATA_DIR / 'metas.json'

def load_metas():
    """Carrega metas do arquivo JSON"""
    if METAS_FILE.exists():
        with open(METAS_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    return []

def save_metas(metas):
    """Salva metas no arquivo JSON"""
    with open(METAS_FILE, 'w', encoding='utf-8') as f:
        json.dump(metas, f, ensure_ascii=False, indent=2, default=str)

@metas_fallback_bp.route('/test-connection', methods=['GET'])
def test_connection():
    """
    Testa se o sistema está funcionando (modo fallback)
    GET /api/test-connection
    """
    return jsonify({
        'success': True,
        'message': 'Sistema funcionando em modo fallback (arquivo JSON)',
        'mode': 'json_fallback'
    }), 200

@metas_fallback_bp.route('/metas', methods=['POST'])
def salvar_meta():
    """
    Salva uma nova meta em arquivo JSON
    POST /api/metas
    """
    try:
        data = request.get_json()
        
        # Validação dos dados obrigatórios
        required_fields = ['companhia', 'metodo_medicao', 'periodicidade', 'ano_meta', 'data_atualizacao']
        for field in required_fields:
            if field not in data or not data[field]:
                return jsonify({
                    'success': False,
                    'message': f'Campo obrigatório ausente: {field}'
                }), 400
        
        # Validação dos valores
        if 'valores' not in data or not data['valores']:
            return jsonify({
                'success': False,
                'message': 'Pelo menos um valor deve ser informado'
            }), 400
        
        # Carregar metas existentes
        metas_existentes = load_metas()
        
        metas_salvas = []
        
        # Processar cada valor/mês
        for valor_data in data['valores']:
            if 'mes' not in valor_data or 'valor' not in valor_data:
                continue
            
            # Criar registro da meta
            nova_meta = {
                'id': len(metas_existentes) + len(metas_salvas) + 1,
                'companhia': data['companhia'],
                'metodo_medicao': data['metodo_medicao'],
                'periodicidade': data['periodicidade'],
                'ano_meta': data['ano_meta'],
                'data_atualizacao': data['data_atualizacao'],
                'mes': valor_data['mes'],
                'valor': float(valor_data['valor']),
                'observacao': valor_data.get('observacao', ''),
                'data_modificacao': datetime.now().isoformat(),
                'data_criacao': datetime.now().isoformat()
            }
            
            metas_salvas.append(nova_meta)
        
        # Adicionar novas metas à lista
        metas_existentes.extend(metas_salvas)
        
        # Salvar no arquivo
        save_metas(metas_existentes)
        
        return jsonify({
            'success': True,
            'message': f'{len(metas_salvas)} meta(s) salva(s) com sucesso em arquivo JSON',
            'data': {
                'companhia': data['companhia'],
                'metodo_medicao': data['metodo_medicao'],
                'periodicidade': data['periodicidade'],
                'ano_meta': data['ano_meta'],
                'total_registros': len(metas_salvas),
                'arquivo': str(METAS_FILE),
                'modo': 'json_fallback'
            }
        }), 201
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Erro ao salvar meta: {str(e)}'
        }), 500

@metas_fallback_bp.route('/metas', methods=['GET'])
def listar_metas():
    """
    Lista metas do arquivo JSON com filtros opcionais
    GET /api/metas?companhia=G3&ano=2025
    """
    try:
        metas = load_metas()
        
        # Aplicar filtros se fornecidos
        if request.args.get('companhia'):
            metas = [m for m in metas if m.get('companhia') == request.args.get('companhia')]
        
        if request.args.get('ano_meta'):
            ano = int(request.args.get('ano_meta'))
            metas = [m for m in metas if m.get('ano_meta') == ano]
        
        if request.args.get('metodo_medicao'):
            metas = [m for m in metas if m.get('metodo_medicao') == request.args.get('metodo_medicao')]
        
        if request.args.get('periodicidade'):
            metas = [m for m in metas if m.get('periodicidade') == request.args.get('periodicidade')]
        
        return jsonify({
            'success': True,
            'data': metas,
            'total': len(metas),
            'modo': 'json_fallback'
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Erro ao listar metas: {str(e)}'
        }), 500

@metas_fallback_bp.route('/metas/<companhia>/<int:ano_meta>', methods=['DELETE'])
def deletar_metas(companhia, ano_meta):
    """
    Deleta metas de uma companhia e ano específicos do arquivo JSON
    DELETE /api/metas/G3/2025
    """
    try:
        metas = load_metas()
        
        # Filtrar metas para manter (remover as que correspondem aos critérios)
        metas_para_manter = [
            m for m in metas 
            if not (m.get('companhia') == companhia and m.get('ano_meta') == ano_meta)
        ]
        
        count_deletadas = len(metas) - len(metas_para_manter)
        
        if count_deletadas == 0:
            return jsonify({
                'success': False,
                'message': 'Nenhuma meta encontrada para deletar'
            }), 404
        
        # Salvar metas restantes
        save_metas(metas_para_manter)
        
        return jsonify({
            'success': True,
            'message': f'{count_deletadas} meta(s) deletada(s) com sucesso',
            'modo': 'json_fallback'
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Erro ao deletar metas: {str(e)}'
        }), 500

