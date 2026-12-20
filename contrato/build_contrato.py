"""Contrato de eventos Majumi Beach Club · PDF A4 con campos rellenables."""
# Uso: python3 build_contrato.py <carpeta_fuentes> ../img/logo.png ../img/logo_dark.png salida.pdf
# Fuentes (Google Fonts, estáticas): CG-Medium, CG-MediumItalic, CG-SemiBold (Cormorant Garamond) y Jost-Light, Jost-Regular, Jost-Medium (.ttf).
import sys, os
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor, Color
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_JUSTIFY

FONTS, LOGO_LIGHT, LOGO_DARK, OUT = sys.argv[1:5]
for n, f in [("CG", "CG-Medium.ttf"), ("CG-It", "CG-MediumItalic.ttf"), ("CG-SB", "CG-SemiBold.ttf"),
             ("Jost-L", "Jost-Light.ttf"), ("Jost", "Jost-Regular.ttf"), ("Jost-M", "Jost-Medium.ttf")]:
    pdfmetrics.registerFont(TTFont(n, os.path.join(FONTS, f)))

PAPER = HexColor("#f6f0e7"); INK = HexColor("#241a14"); MUT = HexColor("#7c6b5c")
CU = HexColor("#b5713f"); CU2 = HexColor("#d9a679"); CU3 = HexColor("#8a4f27")
MAR = HexColor("#110f0e"); TINT = HexColor("#efe4d6"); FIELD = HexColor("#fbf7f1")
LINE = HexColor("#d9c3a8")

W, H = A4
ML = MR = 20 * mm
CW = W - ML - MR
TOP = H - 24 * mm
BOTTOM = 22 * mm

body = ParagraphStyle("b", fontName="Jost-L", fontSize=9.2, leading=13.4, textColor=INK, alignment=TA_JUSTIFY)
note = ParagraphStyle("n", parent=body, fontName="Jost-L", fontSize=8.4, leading=12, textColor=MUT)
bankp = ParagraphStyle("bk", parent=body, fontSize=8.6, leading=12.4, textColor=HexColor("#efe5d8"))


class Doc:
    def __init__(self, path, total):
        self.c = canvas.Canvas(path, pagesize=A4)
        self.c.setTitle("Contrato de reserva y celebración de eventos · Majumi Beach Club")
        self.c.setAuthor("Majumi Beach Club")
        self.c.setSubject("Contrato de eventos editable")
        self.total = total
        self.page = 0
        self.form = self.c.acroForm
        self.first_page()

    # ---------- páginas ----------
    def paper(self):
        c = self.c
        c.setFillColor(PAPER); c.rect(0, 0, W, H, stroke=0, fill=1)
        c.setStrokeColor(Color(181/255, 113/255, 63/255, .3)); c.setLineWidth(.3 * mm / 1.0 * .85)
        c.rect(9 * mm, 9 * mm, W - 18 * mm, H - 18 * mm, stroke=1, fill=0)

    def footer(self):
        c = self.c
        c.setFont("Jost", 6.8); c.setFillColor(HexColor("#9c8b79"))
        txt = "MAJUMI BEACH CLUB  ·  CONTRATO DE EVENTOS"
        c.drawString(ML, 14 * mm, self._spaced(txt))
        c.drawRightString(W - MR, 14 * mm, self._spaced(f"PÁGINA {self.page} DE {self.total}"))

    def _spaced(self, s):
        return s  # tracking via charSpace no disponible en drawString; se mantiene limpio

    def first_page(self):
        self.page = 1
        c = self.c
        self.paper()
        # banda oscura de cabecera
        bh = 74 * mm
        c.setFillColor(MAR); c.rect(0, H - bh, W, bh, stroke=0, fill=1)
        # brillo cobre suave
        c.saveState()
        pth = c.beginPath(); pth.rect(0, H - bh, W, bh); c.clipPath(pth, stroke=0, fill=0)
        for i in range(30):
            c.setFillColor(Color(181/255, 113/255, 63/255, .012))
            c.circle(W - 10 * mm, H - bh, (30 - i) * 4 * mm, stroke=0, fill=1)
        c.restoreState()
        c.setStrokeColor(Color(217/255, 166/255, 121/255, .45)); c.setLineWidth(.85)
        c.rect(9 * mm, H - bh + 6 * mm, W - 18 * mm, bh - 15 * mm, stroke=1, fill=0)
        lw = 19 * mm; lh = lw * 480 / 359
        c.drawImage(LOGO_LIGHT, ML + 4 * mm, H - 16 * mm - lh, lw, lh, mask="auto")
        x = ML + 4 * mm + lw + 12 * mm
        c.setStrokeColor(Color(217/255, 166/255, 121/255, .5)); c.line(x - 6 * mm, H - 18 * mm, x - 6 * mm, H - 16 * mm - lh + 2 * mm)
        c.setFillColor(CU2); c.setFont("CG-It", 14)
        c.drawString(x, H - 27 * mm, "Eventos · Celebraciones · Experiencias")
        c.setFillColor(HexColor("#ffffff")); c.setFont("CG", 27)
        c.drawString(x, H - 39 * mm, "Contrato de reserva")
        c.drawString(x, H - 49 * mm, "y celebración de eventos")
        c.setFont("Jost", 7.2); c.setFillColor(HexColor("#b9a896"))
        c.drawString(x, H - 58 * mm, "MAJUMI BEACH CLUB  ·  PASEO MARÍTIMO ANTONIO BANDERAS, 17  ·  MÁLAGA")
        self.footer()
        self.y = H - bh - 10 * mm

    def new_page(self):
        self.c.showPage()
        self.page += 1
        c = self.c
        self.paper()
        lh = 12 * mm; lw = lh * 359 / 480
        c.drawImage(LOGO_DARK, ML, H - 18 * mm - lh + 4 * mm, lw, lh, mask="auto")
        c.setFont("Jost", 7); c.setFillColor(MUT)
        c.drawRightString(W - MR, H - 20 * mm, "CONTRATO DE RESERVA Y CELEBRACIÓN DE EVENTOS")
        c.setStrokeColor(CU2); c.setLineWidth(.5)
        c.line(ML + lw + 5 * mm, H - 21.2 * mm, W - MR, H - 21.2 * mm)
        self.footer()
        self.y = H - 32 * mm

    def need(self, h):
        if self.y - h < BOTTOM:
            self.new_page()

    # ---------- bloques ----------
    def section(self, num, title, keep=30 * mm):
        self.need(14 * mm + keep)
        c = self.c
        self.y -= 4 * mm
        c.setFillColor(CU); c.setFont("CG-It", 15)
        c.drawString(ML, self.y - 4 * mm, f"{num:02d}")
        c.setFillColor(INK); c.setFont("CG-SB", 16.5)
        c.drawString(ML + 10 * mm, self.y - 4 * mm, title)
        tw = pdfmetrics.stringWidth(title, "CG-SB", 16.5)
        c.setStrokeColor(CU2); c.setLineWidth(.6)
        c.line(ML + 10 * mm + tw + 4 * mm, self.y - 3 * mm, W - MR, self.y - 3 * mm)
        self.y -= 10 * mm

    def para(self, text, style=body, gap=2.2 * mm):
        p = Paragraph(text, style)
        _, h = p.wrap(CW, 1000)
        self.need(h)
        p.drawOn(self.c, ML, self.y - h)
        self.y -= h + gap

    def fields(self, items, gap=3.2 * mm):
        """items: (etiqueta, nombre, fracción de ancho[, valor por defecto])"""
        rh = 11 * mm
        self.need(rh)
        c = self.c
        x = ML
        sp = 5 * mm
        avail = CW - sp * (len(items) - 1)
        for it in items:
            label, name, frac = it[:3]
            val = it[3] if len(it) > 3 else ""
            w = avail * frac
            c.setFont("Jost-M", 6.4); c.setFillColor(CU3)
            c.drawString(x, self.y - 2.6 * mm, label.upper())
            fy = self.y - 10 * mm
            self.form.textfield(name=name, tooltip=label, x=x, y=fy, width=w, height=6.4 * mm,
                                fontName="Helvetica", fontSize=9.5, borderWidth=0,
                                fillColor=FIELD, textColor=INK, value=val, forceBorder=False)
            c.setStrokeColor(LINE); c.setLineWidth(.6); c.line(x, fy, x + w, fy)
            x += w + sp
        self.y -= rh + gap - 3 * mm

    def area(self, label, name, h=16 * mm):
        self.need(h + 6 * mm)
        c = self.c
        c.setFont("Jost-M", 6.4); c.setFillColor(CU3)
        c.drawString(ML, self.y - 2.6 * mm, label.upper())
        fy = self.y - 4 * mm - h
        self.form.textfield(name=name, tooltip=label, x=ML, y=fy, width=CW, height=h,
                            fontName="Helvetica", fontSize=9.5, borderWidth=0, fillColor=FIELD,
                            textColor=INK, fieldFlags="multiline", forceBorder=False)
        c.setStrokeColor(LINE); c.setLineWidth(.6); c.line(ML, fy, ML + CW, fy)
        self.y = fy - 3.5 * mm

    def iva_row(self):
        """Importe total + IVA Sí/No"""
        rh = 11 * mm
        self.need(rh)
        c = self.c
        w = CW * .55
        c.setFont("Jost-M", 6.4); c.setFillColor(CU3)
        c.drawString(ML, self.y - 2.6 * mm, "IMPORTE TOTAL PRESUPUESTADO (€)")
        fy = self.y - 10 * mm
        self.form.textfield(name="presupuesto_total", tooltip="Importe total presupuestado (€)", x=ML, y=fy,
                            width=w, height=6.4 * mm, fontName="Helvetica", fontSize=9.5, borderWidth=0,
                            fillColor=FIELD, textColor=INK, forceBorder=False)
        c.setStrokeColor(LINE); c.setLineWidth(.6); c.line(ML, fy, ML + w, fy)
        x = ML + w + 8 * mm
        c.drawString(x, self.y - 2.6 * mm, "IVA INCLUIDO")
        for i, opt in enumerate(["Sí", "No"]):
            bx = x + i * 22 * mm
            self.form.radio(name="iva_incluido", value="si" if i == 0 else "no", tooltip=f"IVA incluido: {opt}",
                            x=bx, y=fy + .8 * mm, size=4.6 * mm, buttonStyle="cross", shape="square", borderColor=CU,
                            fillColor=FIELD, textColor=CU3, borderWidth=.8, selected=False, forceBorder=True)
            c.setFont("Jost", 9.5); c.setFillColor(INK)
            c.drawString(bx + 6.5 * mm, fy + 2 * mm, opt)
        self.y -= rh + .2 * mm

    def bank_box(self):
        bw = CW; bh = 50 * mm
        self.need(bh + 4 * mm)
        c = self.c
        y0 = self.y - bh
        c.setFillColor(MAR); c.roundRect(ML, y0, bw, bh, 1.5 * mm, stroke=0, fill=1)
        c.setFillColor(CU); c.rect(ML, y0, 1.2 * mm, bh, stroke=0, fill=1)
        px = ML + 8 * mm
        c.setFont("Jost-M", 6.8); c.setFillColor(CU2)
        c.drawString(px, self.y - 7 * mm, "DATOS BANCARIOS PARA LOS PAGOS")
        c.setFont("Jost", 6.6); c.setFillColor(HexColor("#b9a896"))
        c.drawString(px, self.y - 13.5 * mm, "IBAN")
        c.setFont("Jost-M", 17); c.setFillColor(HexColor("#ffffff"))
        c.drawString(px, self.y - 21 * mm, "ES85  0081  7440  1500  0220  1031")
        # columnas
        cols = [("BENEFICIARIO", "Majumi Beach Club"), ("CIF", "B75858829"), ("BANCO", "Banco Sabadell"), ("BIC / SWIFT", "BSABESBB")]
        cx = px
        cws = [44 * mm, 28 * mm, 34 * mm, 30 * mm]
        for (k, v), cw in zip(cols, cws):
            c.setFont("Jost", 6.4); c.setFillColor(HexColor("#b9a896")); c.drawString(cx, self.y - 28.5 * mm, k)
            c.setFont("Jost", 9.5); c.setFillColor(HexColor("#efe5d8")); c.drawString(cx, self.y - 33.2 * mm, v)
            cx += cw
        c.setStrokeColor(Color(217/255, 166/255, 121/255, .35)); c.setLineWidth(.5)
        c.line(px, self.y - 37 * mm, ML + bw - 8 * mm, self.y - 37 * mm)
        c.setFont("Jost-M", 6.6); c.setFillColor(CU2)
        c.drawString(px, self.y - 41.5 * mm, "CONCEPTO OBLIGATORIO")
        c.setFont("CG-SB", 13.5); c.setFillColor(HexColor("#ffffff"))
        c.drawString(px, self.y - 46.5 * mm, "EVENTO + nombre y apellidos")
        c.setFont("CG-It", 11.5); c.setFillColor(CU2)
        c.drawString(px + 63 * mm, self.y - 46.5 * mm, "Ej.: EVENTO María López García")
        self.y = y0 - 4 * mm

    def signatures(self):
        bh = 92 * mm
        self.need(bh)
        c = self.c
        colw = (CW - 10 * mm) / 2
        for i, (title, rows, pre) in enumerate([
            ("El cliente", [("Nombre", "firma_cliente_nombre"), ("DNI / NIE", "firma_cliente_dni")], "firma_cliente"),
            ("Majumi Beach Club", [("Representante", "firma_majumi_representante"), ("Cargo", "firma_majumi_cargo")], "firma_majumi")]):
            x = ML + i * (colw + 10 * mm)
            y = self.y
            c.setFillColor(TINT); c.rect(x, y - bh, colw, bh, stroke=0, fill=1)
            c.setFillColor(CU); c.rect(x, y - .6 * mm, colw, .6 * mm, stroke=0, fill=1)
            ix = x + 5 * mm; iw = colw - 10 * mm
            c.setFont("CG-SB", 15); c.setFillColor(INK); c.drawString(ix, y - 9 * mm, title)
            yy = y - 14 * mm
            for label, name in rows:
                c.setFont("Jost-M", 6.4); c.setFillColor(CU3); c.drawString(ix, yy - 2.6 * mm, label.upper())
                fy = yy - 10 * mm
                self.form.textfield(name=name, tooltip=label, x=ix, y=fy, width=iw, height=6.4 * mm,
                                    fontName="Helvetica", fontSize=9.5, borderWidth=0, fillColor=FIELD,
                                    textColor=INK, forceBorder=False)
                c.setStrokeColor(LINE); c.setLineWidth(.6); c.line(ix, fy, ix + iw, fy)
                yy -= 13 * mm
            c.setFont("Jost-M", 6.4); c.setFillColor(CU3)
            c.drawString(ix, yy - 2.6 * mm, "FIRMA" if i == 0 else "FIRMA Y SELLO")
            sh = 30 * mm
            c.setFillColor(FIELD); c.setStrokeColor(LINE); c.setDash(2, 2)
            c.rect(ix, yy - 4 * mm - sh, iw, sh, stroke=1, fill=1); c.setDash()
            yy = yy - 4 * mm - sh - 4 * mm
            c.setFont("Jost-M", 6.4); c.setFillColor(CU3); c.drawString(ix, yy - 2.6 * mm, "FECHA")
            fy = yy - 10 * mm
            self.form.textfield(name=pre + "_fecha", tooltip="Fecha (dd/mm/aaaa)", x=ix, y=fy, width=40 * mm,
                                height=6.4 * mm, fontName="Helvetica", fontSize=9.5, borderWidth=0,
                                fillColor=FIELD, textColor=INK, forceBorder=False)
            c.setStrokeColor(LINE); c.line(ix, fy, ix + 40 * mm, fy)
        self.y -= bh + 4 * mm

    def contact_card(self):
        h = 30 * mm
        self.need(h + 4 * mm)
        c = self.c
        c.setStrokeColor(CU2); c.setLineWidth(.5)
        c.line(ML, self.y, W - MR, self.y); c.line(ML, self.y - h, W - MR, self.y - h)
        c.line(ML + CW / 2, self.y - 4 * mm, ML + CW / 2, self.y - h + 4 * mm)
        for i, (k, lines) in enumerate([
            ("ESTABLECIMIENTO", ["Majumi Beach Club", "CIF: B75858829", "Paseo Marítimo Antonio Banderas, 17", "29004 Málaga, España"]),
            ("DATOS DE CONTACTO", ["Tel.: 686 118 592", "gerencia@majumibeach.com"])]):
            x = ML + 4 * mm + i * (CW / 2 + 2 * mm)
            c.setFont("Jost-M", 6.6); c.setFillColor(CU3); c.drawString(x, self.y - 6 * mm, k)
            for j, ln in enumerate(lines):
                if j == 0 and i == 0:
                    c.setFont("CG-SB", 12.5); c.setFillColor(INK)
                else:
                    c.setFont("Jost-L", 9); c.setFillColor(INK)
                c.drawString(x, self.y - 12 * mm - j * 4.6 * mm, ln)
        self.y -= h + 6 * mm

    def save(self):
        self.c.save()
        return self.page


def build(path, total):
    d = Doc(path, total)

    d.section(1, "Datos del cliente")
    d.fields([("Nombre y apellidos / Razón social", "cliente_nombre", 1)])
    d.fields([("DNI / NIE / CIF", "cliente_documento", .4), ("Teléfono", "cliente_telefono", .6)])
    d.fields([("Correo electrónico", "cliente_email", 1)])
    d.fields([("Domicilio", "cliente_domicilio", 1)])

    d.section(2, "Datos del evento")
    d.fields([("Tipo de evento", "evento_tipo", 1)])
    d.fields([("Fecha (dd/mm/aaaa)", "evento_fecha", .4), ("Hora de inicio", "evento_hora_inicio", .3),
              ("Hora de finalización", "evento_hora_fin", .3)])
    d.fields([("Espacio o zona reservada", "evento_espacio", 1)])
    d.fields([("Número estimado de asistentes", "evento_asistentes", .5),
              ("Número mínimo garantizado (si procede)", "evento_minimo", .5)])

    d.section(3, "Servicios contratados y presupuesto")
    d.fields([("Menú / formato de servicio", "servicio_menu", 1)])
    d.fields([("Precio por persona (€)", "servicio_precio_pp", .5),
              ("Número de comensales presupuestado", "servicio_comensales", .5)])
    d.area("Servicios adicionales (barra, decoración, música, equipos, etc.)", "servicios_adicionales")
    d.iva_row()
    d.para("El presupuesto, menú y cualquier anexo aceptado por ambas partes formarán parte de este contrato. "
           "Los servicios no incluidos expresamente requerirán aceptación previa y podrán tener un coste adicional.")

    d.section(4, "Reserva y forma de pago", keep=60 * mm)
    d.para("Para bloquear la fecha, el cliente abonará una señal del 50 % del importe total presupuestado. "
           "La reserva quedará confirmada cuando el restaurante haya recibido dicho pago y haya aceptado la contratación.")
    d.para("El 50 % restante deberá abonarse como máximo 30 días naturales antes de la fecha del evento. "
           "En consecuencia, el importe total deberá estar pagado al menos 30 días naturales antes de la celebración.")
    d.para("Si la contratación se realiza cuando falten menos de 30 días naturales para el evento, se abonará el "
           "100 % al formalizar la reserva, salvo acuerdo escrito distinto.")
    d.para("Los pagos se realizarán mediante transferencia bancaria a la cuenta indicada a continuación. En el "
           "concepto de cada transferencia se escribirá la palabra <font name='Jost-M'>EVENTO</font> seguida del "
           "<font name='Jost-M'>nombre y apellidos</font> de la persona titular de la reserva, para poder "
           "identificar el pago. El justificante puede enviarse a gerencia@majumibeach.com.")
    d.bank_box()
    d.fields([("Importe total (€)", "pago_total", .5), ("Señal · 50 % (€)", "pago_senal", .5)])
    d.fields([("Segundo pago · 50 % (€)", "pago_segundo", .5), ("Fecha límite (dd/mm/aaaa)", "pago_fecha_limite", .5)])
    d.fields([("Concepto de la transferencia", "pago_concepto", 1, "EVENTO ")])
    d.fields([("Forma de pago / referencia", "pago_forma", 1, "Transferencia bancaria")])

    d.section(5, "Cancelación y cambios de fecha")
    d.para("El cliente deberá comunicar cualquier cancelación por escrito, con una antelación mínima de 30 días "
           "naturales respecto de la fecha del evento, a gerencia@majumibeach.com o mediante otro medio que permita "
           "acreditar su recepción.")
    d.para("Si la cancelación se comunica con al menos 30 días naturales de antelación, el restaurante realizará la "
           "liquidación de las cantidades abonadas y, en su caso, de los gastos específicos, justificados y no "
           "recuperables que correspondan, de conformidad con la normativa aplicable y las condiciones válidamente pactadas.")
    d.para("Si la cancelación se comunica con menos de 30 días naturales, el restaurante podrá reclamar los perjuicios "
           "económicos efectivamente acreditados que correspondan, teniendo en cuenta los gastos realizados, los "
           "servicios comprometidos, los importes recuperables y las circunstancias del caso. No se entenderá que la "
           "totalidad de lo abonado se pierde automáticamente.")
    d.para("Las solicitudes de cambio de fecha estarán sujetas a disponibilidad y deberán ser aceptadas por escrito por "
           "el restaurante. Cualquier importe que proceda devolver o compensar se determinará conforme a la legislación aplicable.")

    d.section(6, "Número definitivo de asistentes")
    d.para("El cliente comunicará el número definitivo de asistentes con al menos 30 días naturales de antelación. Este "
           "número será la referencia para la planificación, compras, preparación y facturación, de acuerdo con el "
           "presupuesto aceptado.")
    d.para("Las reducciones comunicadas después de esa fecha no reducirán automáticamente el importe contratado, "
           "especialmente cuando existan compras, personal o servicios ya comprometidos. Las ampliaciones estarán "
           "sujetas a disponibilidad y aceptación del restaurante. Cualquier ajuste se confirmará por escrito.")

    d.section(7, "Alergias, intolerancias y necesidades alimentarias")
    d.para("El cliente deberá informar al restaurante, con suficiente antelación y preferiblemente por escrito, de "
           "cualquier alergia, intolerancia o necesidad alimentaria especial de los asistentes.")
    d.para("El restaurante se compromete a prestar especial atención a dicha información y a comunicar al cliente los "
           "ingredientes y los posibles riesgos de contaminación cruzada de los platos solicitados.")
    d.para("Debido a las características de las instalaciones y de los procesos de elaboración, no se puede garantizar "
           "la ausencia total de contaminación cruzada en todos los casos.")
    d.para("La información sobre alergias e intolerancias deberá facilitarse por escrito antes de la celebración del "
           "evento, para que el restaurante pueda valorar las opciones disponibles y adoptar las medidas preventivas correspondientes.")

    d.section(8, "Horarios, decoración y servicios externos")
    d.para("Se respetarán los horarios indicados en este contrato. Toda ampliación deberá ser autorizada previamente y "
           "podrá tener un coste adicional. La decoración, música, animación, proveedores externos, equipos "
           "audiovisuales, instalaciones y cualquier elemento que pueda afectar al espacio, al servicio o a la "
           "seguridad deberán contar con autorización previa del restaurante. El cliente deberá respetar las normas "
           "del establecimiento y las disposiciones administrativas aplicables.")

    d.section(9, "Daños y responsabilidad")
    d.para("Cada parte responderá de los daños y perjuicios que le sean legalmente imputables. El cliente responderá de "
           "los daños materiales causados por él o sus invitados cuando deriven de una actuación intencionada o "
           "negligente y le sean legalmente imputables. Esta cláusula no limita los derechos irrenunciables de los "
           "consumidores ni la responsabilidad que legalmente corresponda al restaurante.")

    d.section(10, "Modificaciones y documentación anexa")
    d.para("Cualquier modificación de los servicios, horarios, presupuesto o condiciones deberá constar por escrito y "
           "ser aceptada por ambas partes. Se adjuntarán, cuando proceda, el presupuesto, menú, plano o distribución, "
           "calendario de pagos y relación de servicios adicionales. En caso de contradicción, prevalecerá el acuerdo "
           "particular posterior firmado o aceptado expresamente por ambas partes, siempre que sea válido conforme a la ley.")

    d.section(11, "Información y aceptación")
    d.para("El cliente declara haber recibido y podido revisar las condiciones del evento, el presupuesto y sus anexos "
           "antes de aceptar. Se entrega una copia del contrato al cliente. Las condiciones no podrán interpretarse en "
           "perjuicio de los derechos que la normativa de consumidores y usuarios reconozca cuando resulte aplicable.")

    d.section(12, "Firmas", keep=130 * mm)
    d.para("Documento modelo: completar los campos, adjuntar el presupuesto y el menú aceptados y entregar una copia a "
           "cada parte. Se recomienda revisión jurídica antes de su uso habitual.", note, gap=4 * mm)
    d.contact_card()
    d.signatures()
    return d.save()


n = build(OUT, 0)
build(OUT, n)
print("pages", n)
