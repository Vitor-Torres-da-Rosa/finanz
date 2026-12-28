# Extrato do Banco Inter em PDF, com dados fictícios (pedido do Vitor,
# 28/12/2026). Substitui o inter.pdf antigo, que tinha nome, CPF e conta de
# verdade. Mesmo desenho: cabeçalho com titular e conta, um bloco por dia
# ("Saldo do dia") e as colunas Valor e Saldo por transação.
#
# Como no extrato original, o saldo do fim não fecha com a soma dos
# lançamentos (o extrato não pega desde o começo da conta), e o app avisa
# "Confira o saldo" depois de importar (teste t72).
#
# Rodar de dentro de testes/amostras: python3 gerar-inter.py
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

DIAS = [
    ('26 de Dezembro de 2024 Saldo do dia: -R$ 300,00', [
        ('Pix enviado: "00019 000000000 FULANO DE TAL 00000000000"', '-R$ 300,00', '-R$ 300,00')]),
    ('27 de Dezembro de 2024 Saldo do dia: R$ 30,00', [
        ('Pix recebido: "Cp :31872495-FULANA DE TAL EXEMPLO"', 'R$ 330,00', 'R$ 30,00')]),
    ('2 de Janeiro de 2025 Saldo do dia: R$ 28,00', [
        ('Imposto IOF Adicional', '-R$ 1,20', 'R$ 28,80'),
        ('Juros Cheque Especial', '-R$ 0,75', 'R$ 28,05'),
        ('Imposto Cheque especial', '-R$ 0,05', 'R$ 28,00')]),
    ('16 de Janeiro de 2025 Saldo do dia: R$ 1.528,01', [
        ('Vencimento Renda Fixa: "LCI DI 15 MESES BANCO INTER SA"', 'R$ 1.500,00', 'R$ 1.528,01')]),
    ('19 de Janeiro de 2025 Saldo do dia: R$ 1.028,01', [
        ('Pix enviado: "Cp :31872495-Fulana de Tal Exemplo"', '-R$ 500,00', 'R$ 1.028,01')]),
    ('25 de Janeiro de 2025 Saldo do dia: R$ 828,01', [
        ('Pix enviado: "Cp :18236120-Ciclano Exemplo"', '-R$ 200,00', 'R$ 828,01')]),
    ('29 de Janeiro de 2025 Saldo do dia: R$ 103,01', [
        ('Pagamento efetuado FACULDADE EXEMPLO CENTRO DE ENSINO SUPERIOR', '-R$ 25,00', 'R$ 603,01')]),
]

c = canvas.Canvas('inter.pdf', pagesize=A4, invariant=1)
c.setFont('Helvetica-Bold', 13)
c.drawString(40, 800, 'inter')
c.setFont('Helvetica-Bold', 8)
c.drawString(40, 778, 'FULANA DE TAL EXEMPLO')
c.setFont('Helvetica', 7)
c.drawString(40, 766, 'CPF/CNPJ: 000.000.000-00, Instituição: Banco Inter, Agência: 0001-9, Conta: 1234567-8')
c.drawString(40, 755, 'Período: 26/12/2024 a 07/09/2026')
c.drawString(40, 735, 'Saldo total          Saldo disponível:      Saldo bloqueado:')
c.drawString(40, 725, 'R$ 0,00              R$ 0,00                R$ 0,00')
y = 703
primeiro = True
for dia, itens in DIAS:
    c.setFont('Helvetica-Bold', 7.5)
    c.drawString(40, y, dia)
    if primeiro:
        c.drawRightString(500, y, 'Valor')
        c.drawRightString(560, y, 'Saldo por transação')
        primeiro = False
    c.setFont('Helvetica', 7)
    y -= 13
    for i, (desc, valor, saldo) in enumerate(itens):
        if i:
            y -= 12
        c.drawString(45, y, desc)
        c.drawRightString(500, y, valor)
        c.drawRightString(560, y, saldo)
    y -= 16
c.showPage()
c.save()
print('inter.pdf gerado')
