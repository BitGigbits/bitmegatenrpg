@echo off
rem Recorta o fundo de imagens com IA. Uso: tools\recortar.cmd imagem.png   (ou uma pasta com imagens)
"%LOCALAPPDATA%\Programs\Python\Python312\python.exe" "%~dp0recortar.py" %*
