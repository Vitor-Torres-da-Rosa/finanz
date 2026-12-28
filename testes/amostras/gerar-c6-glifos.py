# Extrato do C6 desenhado letra por letra, como o PDF de verdade do banco
# sai de alguns celulares: cada caractere é um texto separado na página, e o
# leitor precisa juntar as letras pela posição. Dados fictícios (pedido do
# Vitor, 28/12/2026); substitui o c6-glifos.pdf antigo, que tinha nomes
# reais. O teste t65 confere as categorias de cada linha: posto vira
# Combustível, faculdade vira Educação, Uber vira Aplicativo, drogaria vira
# Farmácia.
#
# Rodar de dentro de testes/amostras: python3 gerar-c6-glifos.py
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfgen import canvas

LINHAS = [
    ('06/09', '08/09', 'Saída PIX', 'Pix enviado para POSTO DE COMBUSTIVEL EXEMPLO LTDA', '-R$ 198,40'),
    ('09/09', '09/09', 'Entrada PIX', 'Pix recebido c6 de CICLANO EXEMPLO SILVA', 'R$ 35,00'),
    ('12/09', '12/09', 'Saída PIX', 'Pix enviado para FACULDADE EXEMPLO', '-R$ 189,90'),
    ('02/10', '02/10', 'Entradas', 'RECEBIMENTO SALARIO', 'R$ 2.500,00'),
    ('07/10', '07/10', 'Saída PIX', 'Pix enviado para UBER DO BRASIL TECNOLOGIA LTDA', '-R$ 14,90'),
    ('15/10', '15/10', 'Saída PIX', 'Pix enviado para DROGARIA EXEMPLO FILIAL', '-R$ 59,90'),
]


def letra_por_letra(c, x, y, texto):
    for ch in texto:
        c.drawString(x, y, ch)
        x += stringWidth(ch, 'Helvetica', 7)


c = canvas.Canvas('c6-glifos.pdf', pagesize=A4, invariant=1)
c.setFont('Helvetica', 7)
c.drawString(40, 820, 'Banco C6 S.A.')
c.drawString(40, 810, 'Setembro 2025 ( 06/09/2025 - 30/09/2025 )')
y = 800
for linha in LINHAS:
    for x, texto in zip((40, 100, 160, 240, 480), linha):
        letra_por_letra(c, x, y, texto)
    y -= 12
c.showPage()
c.save()
print('c6-glifos.pdf gerado')
