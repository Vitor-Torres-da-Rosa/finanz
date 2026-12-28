# Extrato do C6 em PDF, com dados fictícios (pedido do Vitor, 28/12/2026).
# Substitui o c6-aberto.pdf antigo, que tinha nomes reais: mesmo desenho
# (ReportLab, colunas, fontes, a linha "Saldo do dia" no meio), mesmas datas
# e o mesmo tipo de cada lançamento, com nomes e valores inventados.
#
# Gera também as cópias com senha (12345678) que os testes de PDF cifrado
# usam, uma por jeito de cifrar:
#   c6-senha-aes128.pdf, c6-senha-rc4.pdf  RC4 128 bits (ReportLab)
#   lote-a.pdf = c6-senha-aes128.pdf, lote-b.pdf = c6-senha-rc4.pdf
#   c6-senha-aes128b.pdf  AES-128 (V4, AESV2), cifrado pelo pypdf
#   c6-senha-aes256.pdf   AES-256 (V5 R6, AESV3), cifrado pelo pypdf
#   c6-senha-rc4b.pdf     RC4 128 bits, cifrado pelo pypdf
#
# Rodar de dentro de testes/amostras: python3 gerar-c6-aberto.py
import io
import shutil

from reportlab.lib import pdfencrypt
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from pypdf import PdfReader, PdfWriter

SENHA = '12345678'

# (data, data de processamento, tipo, descrição, valor)
# None no lugar de uma linha = a linha "Saldo do dia".
LINHAS = [
    ('06/09', '08/09', 'Saída PIX', 'Pix enviado para POSTO DE COMBUSTIVEL EXEMPLO LTDA', '-R$ 198,40'),
    ('06/09', '08/09', 'Saída PIX', 'Pix enviado para FULANO DE TAL EXEMPLO', '-R$ 0,01'),
    ('06/09', '08/09', 'Saída PIX', 'Pix enviado para FULANO DE TAL EXEMPLO', '-R$ 45,00'),
    ('08/09', '08/09', 'Saída PIX', 'Pix enviado para LOJA EXEMPLO INSTITUICAO DE PAG', '-R$ 32,90'),
    ('09/09', '09/09', 'Saída PIX', 'Pix enviado para CICLANO EXEMPLO SILVA', '-R$ 35,00'),
    ('09/09', '09/09', 'Saída PIX', 'Pix enviado para BELTRANO EXEMPLO DA SILVA', '-R$ 60,00'),
    ('09/09', '09/09', 'Entrada PIX', 'Pix recebido c6 de CICLANO EXEMPLO SILVA', 'R$ 35,00'),
    ('11/09', '11/09', 'Saída PIX', 'Pix enviado para Fulano Exemplo Moreira', '-R$ 25,00'),
    None,
    ('12/09', '12/09', 'Entrada PIX', 'Pix recebido de BELTRANO EXEMPLO SILVA', 'R$ 110,00'),
    ('12/09', '12/09', 'Saída PIX', 'Pix enviado para FACULDADE EXEMPLO', '-R$ 189,90'),
    ('14/09', '15/09', 'Entrada PIX', 'Pix recebido de 12345678 CICLANA EXEMPLO', 'R$ 150,00'),
    ('18/09', '18/09', 'Débito de Cartão', 'LOJA DO FULANO DA SIL CIDADE BRA', '-R$ 22,50'),
    ('02/10', '01/10', 'Outros gastos', 'IOF CHEQUE ESPECIAL', '-R$ 0,05'),
    ('02/10', '02/10', 'Entradas', 'RECEBIMENTO SALARIO', 'R$ 2.500,00'),
    ('02/10', '02/10', 'Pagamento', 'PGTO FAT CARTAO C6', '-R$ 1.150,00'),
    ('07/10', '07/10', 'Saída PIX', 'Pix enviado para BELTRANA EXEMPLO DE SOUZA', '-R$ 300,00'),
]
SALDO_DO_DIA = ('Saldo do dia 11/09/25', 'R$ 250,00')


def desenhar(c):
    c.setFont('Helvetica-Bold', 16)
    c.drawString(40, 800, 'Extrato')
    c.setFont('Helvetica', 7)
    c.drawString(300, 796, 'Período - 6 de setembro de 2025 até 6 de setembro de 2026')
    c.setFont('Helvetica-Bold', 9)
    c.drawString(40, 770, 'Setembro 2025  ( 06/09/2025 - 30/09/2025 )')
    c.drawString(330, 770, 'Entradas: R$ 295,00')
    c.drawString(450, 770, 'Saídas: R$ 608,71')
    c.setFont('Helvetica-Bold', 7)
    for x, t in ((40, 'Data'), (100, 'Data'), (160, 'Tipo'), (240, 'Descrição'), (500, 'Valor')):
        c.drawString(x, 752, t)
    c.setFont('Helvetica', 7)
    y = 738
    for linha in LINHAS:
        if linha is None:
            c.setFont('Helvetica-Bold', 7)
            c.drawString(40, y, SALDO_DO_DIA[0])
            c.drawRightString(545, y, SALDO_DO_DIA[1])
            c.setFont('Helvetica', 7)
            y -= 16
            continue
        data, proc, tipo, desc, valor = linha
        c.drawString(40, y, data)
        c.drawString(100, y, proc)
        c.drawString(160, y, tipo)
        c.drawString(240, y, desc)
        c.drawRightString(545, y, valor)
        y -= 12
    c.showPage()
    c.save()


def gerar(caminho, cifra=None):
    c = canvas.Canvas(caminho, pagesize=A4, invariant=1, encrypt=cifra)
    desenhar(c)


def gerar_bytes():
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4, invariant=1)
    desenhar(c)
    return buf.getvalue()


def cifrar_pypdf(origem, destino, algoritmo):
    leitor = PdfReader(io.BytesIO(origem))
    escritor = PdfWriter()
    for pagina in leitor.pages:
        escritor.add_page(pagina)
    escritor.encrypt(user_password=SENHA, owner_password='dono-' + algoritmo, algorithm=algoritmo)
    with open(destino, 'wb') as f:
        escritor.write(f)


gerar('c6-aberto.pdf')
gerar('c6-senha-aes128.pdf', pdfencrypt.StandardEncryption(SENHA, ownerPassword='dono-a', strength=128))
gerar('c6-senha-rc4.pdf', pdfencrypt.StandardEncryption(SENHA, ownerPassword='dono-b', strength=128))
shutil.copyfile('c6-senha-aes128.pdf', 'lote-a.pdf')
shutil.copyfile('c6-senha-rc4.pdf', 'lote-b.pdf')
limpo = gerar_bytes()
cifrar_pypdf(limpo, 'c6-senha-aes128b.pdf', 'AES-128')
cifrar_pypdf(limpo, 'c6-senha-aes256.pdf', 'AES-256')
cifrar_pypdf(limpo, 'c6-senha-rc4b.pdf', 'RC4-128')
print('c6-aberto.pdf e as 7 cópias com senha geradas')
