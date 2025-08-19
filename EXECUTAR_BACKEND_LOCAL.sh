#!/bin/bash

echo "========================================"
echo "  SISTEMA DE METAS INTERNACIONAIS"
echo "  Backend Local - PostgreSQL"
echo "========================================"
echo

echo "[1/3] Verificando Python..."
python3 --version
if [ $? -ne 0 ]; then
    echo "ERRO: Python não encontrado!"
    echo "Instale Python 3.8+ em: https://python.org"
    exit 1
fi

echo
echo "[2/3] Instalando dependências..."
cd backend_metas
pip3 install -r requirements.txt
if [ $? -ne 0 ]; then
    echo "ERRO: Falha ao instalar dependências!"
    exit 1
fi

echo
echo "[3/3] Iniciando backend Flask..."
echo "Backend rodará em: http://localhost:5000"
echo "PostgreSQL: 192.168.171.158:5432"
echo
echo "Pressione Ctrl+C para parar o servidor"
echo "========================================"
python3 src/main.py

