"""Contrato de eventos Majumi Beach Club · PDF A4 compacto (2 páginas) con campos rellenables.
# Uso: python3 build_contrato.py <carpeta_fuentes> ../img/logo.png ../img/logo_dark.png salida.pdf
# Fuentes (Google Fonts, estáticas): CG-Medium, CG-MediumItalic, CG-SemiBold (Cormorant Garamond)
# y Jost-Light, Jost-Regular, Jost-Medium (.ttf).
"""
import sys, os
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor, Color
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, Frame, Spacer, KeepTogether
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_JUSTIFY

FONTS, LOGO_LIGHT, LOGO_DARK, OUT = sys.argv[1:5]
for n, f in [("CG", "CG-Medium.ttf"), ("CG-It", "CG-MediumItalic.ttf"), ("CG-SB", "CG-SemiBold.ttf"),
             ("Jost-L", "Jost-Light.ttf"), ("Jost", "Jost-Regular.ttf"), ("Jost-M", "Jost-Medium.ttf")]:
    pdfmetrics.registerFont(TTFont(n, os.path.join(FONTS, f)))

PAPER = HexColor("#f6f0e7"); INK = HexColor("#241a14"); MUT = HexColor("#7c6b5c")
CU = HexColor("#b5713f"); CU2 = HexColor("#d9a679"); CU3 = HexColor("#8a4f27")
MAR = HexColor("#110f0e"); TINT = HexColor("#efe4d6"); FIELD = HexColor("#fbf7f1")
LINE = HexColor("#d9c3a8"); LIGHT = HexColor("#efe5d8"); GREY = HexColor("#b9a896")
CU2A = lambda a: Color(217/255, 166/255, 121/255, a)

W, H = A4
ML = MR = 16 * mm
CW = W - ML - MR
BOTTOM = 17 * mm

body = ParagraphStyle("b", fontName="Jost-L", fontSize=8.3, leading=11.3, textColor=INK, alignment=TA_JUSTIFY,
                      spaceAfter=1.4 * mm)
note = ParagraphStyle("n", parent=body, fontSize=7.4, leading=9.8, textColor=MUT, spaceAfter=0)
head = ParagraphStyle("h", fontName="CG-SB", fontSize=12.5, leading=14, textColor=INK, spaceBefore=1.6 * mm,
                      spaceAfter=1.2 * mm)


def H_(num, title):
    return Paragraph(f"<font name='CG-It' color='#b5713f'>{num:02d}</font>&nbsp;&nbsp;{title}", head)


class Doc:
    def __init__(self, path):
        self.c = canvas.Canvas(path, pagesize=A4)
        self.c.setTitle("Contrato de reserva y celebración de eventos · Majumi Beach Club")
        self.c.setAuthor("Majumi Beach Club")
        self.form = self.c.acroForm
        self.page = 1
        self.first_page()

    # ---------- páginas ----------
    def paper(self):
        c = self.c
        c.setFillColor(PAPER); c.rect(0, 0, W, H, stroke=0, fill=1)
        c.setStrokeColor(Color(181/255, 113/255, 63/255, .3)); c.setLineWidth(.7)
        c.rect(7 * mm, 7 * mm, W - 14 * mm, H - 14 * mm, stroke=1, fill=0)

    def footer(self, total):
        c = self.c
        c.setFont("Jost", 6.4); c.setFillColor(HexColor("#9c8b79"))
        c.drawString(ML, 10.5 * mm, "MAJUMI BEACH CLUB  ·  CONTRATO DE EVENTOS")
        c.drawRightString(W - MR, 10.5 * mm, f"PÁGINA {self.page} DE {total}")

    def first_page(self):
        c = self.c
        self.paper()
        bh = 40 * mm
        c.setFillColor(MAR); c.rect(0, H - bh, W, bh, stroke=0, fill=1)
        c.saveState()
        pth = c.beginPath(); pth.rect(0, H - bh, W, bh); c.clipPath(pth, stroke=0, fill=0)
        for i in range(30):
            c.setFillColor(Color(181/255, 113/255, 63/255, .012))
            c.circle(W - 10 * mm, H - bh, (30 - i) * 3 * mm, stroke=0, fill=1)
        c.restoreState()
        c.setStrokeColor(CU2A(.45)); c.setLineWidth(.7)
        c.rect(7 * mm, H - bh + 4 * mm, W - 14 * mm, bh - 11 * mm, stroke=1, fill=0)
        lw = 13 * mm; lh = lw * 480 / 359
        c.drawImage(LOGO_LIGHT, ML + 2 * mm, H - 11.5 * mm - lh, lw, lh, mask="auto")
        x = ML + 2 * mm + lw + 9 * mm
        c.setStrokeColor(CU2A(.5)); c.line(x - 4.5 * mm, H - 12 * mm, x - 4.5 * mm, H - 11.5 * mm - lh)
        c.setFillColor(CU2); c.setFont("CG-It", 11.5)
        c.drawString(x, H - 16.5 * mm, "Eventos · Celebraciones · Experiencias")
        c.setFillColor(HexColor("#ffffff")); c.setFont("CG", 21)
        c.drawString(x, H - 24.5 * mm, "Contrato de reserva y celebración de eventos")
        c.setFont("Jost", 6.6); c.setFillColor(GREY)
        c.drawString(x, H - 30 * mm, "MAJUMI BEACH CLUB  ·  CIF B75858829  ·  PASEO MARÍTIMO ANTONIO BANDERAS, 17  ·  29004 MÁLAGA  ·  686 118 592")
        self.y = H - bh - 4 * mm

    def new_page(self, total):
        self.footer(total)
        self.c.showPage()
        self.page += 1
        c = self.c
        self.paper()
        lh = 9 * mm; lw = lh * 359 / 480
        c.drawImage(LOGO_DARK, ML, H - 12 * mm - lh, lw, lh, mask="auto")
        c.setFont("Jost", 6.6); c.setFillColor(MUT)
        c.drawRightString(W - MR, H - 18.5 * mm, "CONTRATO DE RESERVA Y CELEBRACIÓN DE EVENTOS")
        c.setStrokeColor(CU2); c.setLineWidth(.5)
        c.line(ML + lw + 4 * mm, H - 19.6 * mm, W - MR, H - 19.6 * mm)
        self.y = H - 24 * mm

    # ---------- bloques ----------
    def section(self, num, title):
        c = self.c
        self.y -= 3 * mm
        c.setFillColor(CU); c.setFont("CG-It", 12.5)
        c.drawString(ML, self.y - 3.6 * mm, f"{num:02d}")
        c.setFillColor(INK); c.setFont("CG-SB", 13.5)
        c.drawString(ML + 7.5 * mm, self.y - 3.6 * mm, title)
        tw = pdfmetrics.stringWidth(title, "CG-SB", 13.5)
        c.setStrokeColor(CU2); c.setLineWidth(.55)
        c.line(ML + 7.5 * mm + tw + 3 * mm, self.y - 2.8 * mm, W - MR, self.y - 2.8 * mm)
        self.y -= 6.4 * mm

    def para(self, text, style=body):
        p = Paragraph(text, style)
        _, h = p.wrap(CW, 1000)
        p.drawOn(self.c, ML, self.y - h)
        self.y -= h + style.spaceAfter

    def tf(self, name, label, x, y, w, h=5.2 * mm, value="", multiline=False):
        kw = dict(fieldFlags="multiline") if multiline else {}
        self.form.textfield(name=name, tooltip=label, x=x, y=y, width=w, height=h, fontName="Helvetica",
                            fontSize=0 if multiline else 9, borderWidth=0, fillColor=FIELD, textColor=INK,
                            value=value, forceBorder=False, **kw)
        self.c.setStrokeColor(LINE); self.c.setLineWidth(.55); self.c.line(x, y, x + w, y)

    def label(self, x, y, text):
        self.c.setFont("Jost-M", 5.8); self.c.setFillColor(CU3)
        self.c.drawString(x, y, text.upper())

    def fields(self, items, x0=ML, width=CW):
        """items: (etiqueta, nombre, fracción de ancho[, valor por defecto])"""
        x = x0; sp = 4 * mm
        avail = width - sp * (len(items) - 1)
        for it in items:
            label, name, frac = it[:3]
            w = avail * frac
            self.label(x, self.y - 2.2 * mm, label)
            self.tf(name, label, x, self.y - 8 * mm, w, value=it[3] if len(it) > 3 else "")
            x += w + sp
        self.y -= 10.4 * mm

    def area(self, label, name, h=12 * mm):
        self.label(ML, self.y - 2.2 * mm, label)
        fy = self.y - 3.2 * mm - h
        self.tf(name, label, ML, fy, CW, h=h, multiline=True)
        self.y = fy - 1.6 * mm

    def total_iva(self):
        c = self.c
        w = CW * .4
        self.label(ML, self.y - 2.2 * mm, "Importe total presupuestado (€)")
        fy = self.y - 8 * mm
        self.tf("presupuesto_total", "Importe total presupuestado (€)", ML, fy, w)
        x = ML + w + 8 * mm
        self.label(x, self.y - 2.2 * mm, "IVA incluido")
        for i, opt in enumerate(["Sí", "No"]):
            bx = x + i * 18 * mm
            self.form.radio(name="iva_incluido", value="si" if i == 0 else "no", tooltip=f"IVA incluido: {opt}",
                            x=bx, y=fy + .5 * mm, size=4.2 * mm, buttonStyle="cross", shape="square",
                            borderColor=CU, fillColor=FIELD, textColor=CU3, borderWidth=.8, selected=False,
                            forceBorder=True)
            c.setFont("Jost", 9); c.setFillColor(INK)
            c.drawString(bx + 5.8 * mm, fy + 1.6 * mm, opt)
        self.y -= 10.4 * mm

    def bank_box(self):
        c = self.c
        bh = 25 * mm
        y0 = self.y - bh
        c.setFillColor(MAR); c.roundRect(ML, y0, CW, bh, 1.3 * mm, stroke=0, fill=1)
        c.setFillColor(CU); c.rect(ML, y0, 1.1 * mm, bh, stroke=0, fill=1)
        px = ML + 6 * mm
        top = self.y
        c.setFont("Jost-M", 6.2); c.setFillColor(CU2)
        c.drawString(px, top - 5.5 * mm, "DATOS BANCARIOS PARA LOS PAGOS  ·  IBAN")
        c.setFont("Jost-M", 14.5); c.setFillColor(HexColor("#ffffff"))
        c.drawString(px, top - 12 * mm, "ES85  0081  7440  1500  0220  1031")
        cx = px
        for (k, v), cw in zip([("BENEFICIARIO", "Majumi Beach Club"), ("CIF", "B75858829"),
                               ("BANCO", "Banco Sabadell"), ("BIC", "BSABESBB")],
                              [30 * mm, 19 * mm, 25 * mm, 18 * mm]):
            c.setFont("Jost", 5.8); c.setFillColor(GREY); c.drawString(cx, top - 17.2 * mm, k)
            c.setFont("Jost", 8.2); c.setFillColor(LIGHT); c.drawString(cx, top - 21 * mm, v)
            cx += cw
        # columna derecha: concepto
        rx = ML + CW * .64
        c.setStrokeColor(CU2A(.35)); c.setLineWidth(.5)
        c.line(rx - 5 * mm, top - 4 * mm, rx - 5 * mm, y0 + 4 * mm)
        c.setFont("Jost-M", 6.2); c.setFillColor(CU2)
        c.drawString(rx, top - 5.5 * mm, "CONCEPTO OBLIGATORIO")
        c.setFont("CG-SB", 14); c.setFillColor(HexColor("#ffffff"))
        c.drawString(rx, top - 11.5 * mm, "EVENTO")
        c.drawString(rx, top - 16.5 * mm, "+ nombre y apellidos")
        c.setFont("CG-It", 10); c.setFillColor(CU2)
        c.drawString(rx, top - 21.5 * mm, "Ej.: EVENTO María López García")
        self.y = y0 - 2.6 * mm

    def _flow(self, story, top, bottom, draw):
        """Reparte story en dos columnas entre top y bottom. Devuelve (cabe, y_final_más_baja)."""
        gap = 7 * mm
        colw = (CW - gap) / 2
        col = 0; y = top; lowest = top
        i = 0
        while i < len(story):
            is_h, p = story[i]
            x = ML + col * (colw + gap)
            _, h = p.wrap(colw, 10000)
            need = h
            if is_h:
                _, h2 = story[i + 1][1].wrap(colw, 10000)
                need = h + min(h2, 3 * body.leading)
            sb = p.style.spaceBefore if y < top else 0
            if y - sb - need < bottom:
                if not is_h:
                    parts = p.split(colw, y - bottom)
                    if len(parts) == 2:
                        _, h0 = parts[0].wrap(colw, 10000)
                        if draw:
                            parts[0].drawOn(self.c, x, y - h0)
                        lowest = min(lowest, y - h0)
                        story[i] = (False, parts[1])
                col += 1
                if col == 2:
                    return False, lowest
                y = top
                continue
            y -= sb
            if draw:
                p.drawOn(self.c, x, y - h)
            y -= h + p.style.spaceAfter
            lowest = min(lowest, y)
            i += 1
        return True, lowest

    def legal_columns(self, make_story):
        """Dos columnas equilibradas: busca el límite inferior más alto en el que cabe todo."""
        top = self.y
        lo, hi = BOTTOM, top - 20 * mm  # lo cabe (si no, el texto no cabe en la página)
        ok, _ = self._flow(make_story(), top, lo, False)
        if not ok:
            raise RuntimeError("Las cláusulas no caben en una página")
        for _ in range(30):
            mid = (lo + hi) / 2
            if self._flow(make_story(), top, mid, False)[0]:
                lo = mid
            else:
                hi = mid
        _, lowest = self._flow(make_story(), top, lo, True)
        self.y = lowest

    def signatures(self):
        c = self.c
        bh = 52 * mm
        colw = (CW - 7 * mm) / 2
        y = self.y
        for i, (title, rows, pre, sig) in enumerate([
            ("El cliente", [("Nombre", "firma_cliente_nombre", .62), ("DNI / NIE", "firma_cliente_dni", .38)],
             "firma_cliente", "Firma"),
            ("Majumi Beach Club", [("Representante", "firma_majumi_representante", .62),
                                   ("Cargo", "firma_majumi_cargo", .38)], "firma_majumi", "Firma y sello")]):
            x = ML + i * (colw + 7 * mm)
            c.setFillColor(TINT); c.rect(x, y - bh, colw, bh, stroke=0, fill=1)
            c.setFillColor(CU); c.rect(x, y - .6 * mm, colw, .6 * mm, stroke=0, fill=1)
            ix = x + 4 * mm; iw = colw - 8 * mm
            c.setFont("CG-SB", 12.5); c.setFillColor(INK); c.drawString(ix, y - 6.5 * mm, title)
            self.y = y - 8.5 * mm
            self.fields(rows, ix, iw)
            self.label(ix, self.y - 2.2 * mm, sig)
            sh = 21 * mm
            c.setFillColor(FIELD); c.setStrokeColor(LINE); c.setDash(2, 2)
            c.rect(ix, self.y - 3.2 * mm - sh, iw * .62, sh, stroke=1, fill=1); c.setDash()
            fx = ix + iw * .62 + 4 * mm
            self.label(fx, self.y - 2.2 * mm, "Fecha")
            self.tf(pre + "_fecha", "Fecha (dd/mm/aaaa)", fx, self.y - 8 * mm, iw * .38 - 4 * mm)
        self.y = y - bh

    def save(self, total):
        self.footer(total)
        self.c.save()
        return self.page


T = {
 5: ["El cliente deberá comunicar cualquier cancelación por escrito, con una antelación mínima de 30 días naturales "
     "respecto de la fecha del evento, a gerencia@majumibeach.com o mediante otro medio que permita acreditar su recepción.",
     "Si la cancelación se comunica con al menos 30 días naturales de antelación, el restaurante realizará la liquidación "
     "de las cantidades abonadas y, en su caso, de los gastos específicos, justificados y no recuperables que "
     "correspondan, de conformidad con la normativa aplicable y las condiciones válidamente pactadas.",
     "Si la cancelación se comunica con menos de 30 días naturales, el restaurante podrá reclamar los perjuicios "
     "económicos efectivamente acreditados que correspondan, teniendo en cuenta los gastos realizados, los servicios "
     "comprometidos, los importes recuperables y las circunstancias del caso. No se entenderá que la totalidad de lo "
     "abonado se pierde automáticamente.",
     "Las solicitudes de cambio de fecha estarán sujetas a disponibilidad y deberán ser aceptadas por escrito por el "
     "restaurante. Cualquier importe que proceda devolver o compensar se determinará conforme a la legislación aplicable."],
 6: ["El cliente comunicará el número definitivo de asistentes con al menos 30 días naturales de antelación. Este "
     "número será la referencia para la planificación, compras, preparación y facturación, de acuerdo con el "
     "presupuesto aceptado.",
     "Las reducciones comunicadas después de esa fecha no reducirán automáticamente el importe contratado, "
     "especialmente cuando existan compras, personal o servicios ya comprometidos. Las ampliaciones estarán sujetas a "
     "disponibilidad y aceptación del restaurante. Cualquier ajuste se confirmará por escrito."],
 7: ["El cliente deberá informar al restaurante, con suficiente antelación y preferiblemente por escrito, de cualquier "
     "alergia, intolerancia o necesidad alimentaria especial de los asistentes.",
     "El restaurante se compromete a prestar especial atención a dicha información y a comunicar al cliente los "
     "ingredientes y los posibles riesgos de contaminación cruzada de los platos solicitados.",
     "Debido a las características de las instalaciones y de los procesos de elaboración, no se puede garantizar la "
     "ausencia total de contaminación cruzada en todos los casos.",
     "La información sobre alergias e intolerancias deberá facilitarse por escrito antes de la celebración del evento, "
     "para que el restaurante pueda valorar las opciones disponibles y adoptar las medidas preventivas correspondientes."],
 8: ["Se respetarán los horarios indicados en este contrato. Toda ampliación deberá ser autorizada previamente y podrá "
     "tener un coste adicional. La decoración, música, animación, proveedores externos, equipos audiovisuales, "
     "instalaciones y cualquier elemento que pueda afectar al espacio, al servicio o a la seguridad deberán contar con "
     "autorización previa del restaurante. El cliente deberá respetar las normas del establecimiento y las "
     "disposiciones administrativas aplicables."],
 9: ["Cada parte responderá de los daños y perjuicios que le sean legalmente imputables. El cliente responderá de los "
     "daños materiales causados por él o sus invitados cuando deriven de una actuación intencionada o negligente y le "
     "sean legalmente imputables. Esta cláusula no limita los derechos irrenunciables de los consumidores ni la "
     "responsabilidad que legalmente corresponda al restaurante."],
 10: ["Cualquier modificación de los servicios, horarios, presupuesto o condiciones deberá constar por escrito y ser "
      "aceptada por ambas partes. Se adjuntarán, cuando proceda, el presupuesto, menú, plano o distribución, calendario "
      "de pagos y relación de servicios adicionales. En caso de contradicción, prevalecerá el acuerdo particular "
      "posterior firmado o aceptado expresamente por ambas partes, siempre que sea válido conforme a la ley."],
 11: ["El cliente declara haber recibido y podido revisar las condiciones del evento, el presupuesto y sus anexos antes "
      "de aceptar. Se entrega una copia del contrato al cliente. Las condiciones no podrán interpretarse en perjuicio de "
      "los derechos que la normativa de consumidores y usuarios reconozca cuando resulte aplicable."],
}
TITLES = {5: "Cancelación y cambios de fecha", 6: "Número definitivo de asistentes",
          7: "Alergias, intolerancias y necesidades alimentarias", 8: "Horarios, decoración y servicios externos",
          9: "Daños y responsabilidad", 10: "Modificaciones y documentación anexa", 11: "Información y aceptación"}


def build(path, total):
    d = Doc(path)

    d.section(1, "Datos del cliente")
    d.fields([("Nombre y apellidos / Razón social", "cliente_nombre", .66), ("DNI / NIE / CIF", "cliente_documento", .34)])
    d.fields([("Teléfono", "cliente_telefono", .34), ("Correo electrónico", "cliente_email", .66)])
    d.fields([("Domicilio", "cliente_domicilio", 1)])

    d.section(2, "Datos del evento")
    d.fields([("Tipo de evento", "evento_tipo", .5), ("Espacio o zona reservada", "evento_espacio", .5)])
    d.fields([("Fecha (dd/mm/aaaa)", "evento_fecha", .2), ("Hora de inicio", "evento_hora_inicio", .17),
              ("Hora de finalización", "evento_hora_fin", .19), ("Nº estimado de asistentes", "evento_asistentes", .21),
              ("Mínimo garantizado (si procede)", "evento_minimo", .23)])

    d.section(3, "Servicios contratados y presupuesto")
    d.fields([("Menú / formato de servicio", "servicio_menu", .56), ("Precio por persona (€)", "servicio_precio_pp", .2),
              ("Nº de comensales presupuestado", "servicio_comensales", .24)])
    d.area("Servicios adicionales (barra, decoración, música, equipos, etc.)", "servicios_adicionales")
    d.total_iva()
    d.para("El presupuesto, menú y cualquier anexo aceptado por ambas partes formarán parte de este contrato. Los "
           "servicios no incluidos expresamente requerirán aceptación previa y podrán tener un coste adicional.")

    d.section(4, "Reserva y forma de pago")
    d.para("Para bloquear la fecha, el cliente abonará una señal del 50 % del importe total presupuestado. La reserva "
           "quedará confirmada cuando el restaurante haya recibido dicho pago y haya aceptado la contratación. "
           "El 50 % restante deberá abonarse como máximo 30 días naturales antes de la fecha del evento. En consecuencia, "
           "el importe total deberá estar pagado al menos 30 días naturales antes de la celebración.")
    d.para("Si la contratación se realiza cuando falten menos de 30 días naturales para el evento, se abonará el 100 % "
           "al formalizar la reserva, salvo acuerdo escrito distinto.")
    d.para("Los pagos se realizarán mediante transferencia bancaria a la cuenta indicada a continuación. En el concepto "
           "de cada transferencia se escribirá la palabra <font name='Jost-M'>EVENTO</font> seguida del "
           "<font name='Jost-M'>nombre y apellidos</font> de la persona titular de la reserva, para poder identificar "
           "el pago. El justificante puede enviarse a gerencia@majumibeach.com.")
    d.bank_box()
    d.fields([("Importe total (€)", "pago_total", .25), ("Señal · 50 % (€)", "pago_senal", .25),
              ("Segundo pago · 50 % (€)", "pago_segundo", .25), ("Fecha límite (dd/mm/aaaa)", "pago_fecha_limite", .25)])
    d.fields([("Concepto de la transferencia", "pago_concepto", .58, "EVENTO "),
              ("Forma de pago / referencia", "pago_forma", .42, "Transferencia bancaria")])

    d.new_page(total)
    def make_story():
        story = []
        for k in range(5, 12):
            story.append((True, H_(k, TITLES[k])))
            story.extend((False, Paragraph(t, body)) for t in T[k])
        return story
    d.legal_columns(make_story)

    d.y -= 1 * mm
    d.section(12, "Firmas")
    d.para("Documento modelo: completar los campos, adjuntar el presupuesto y el menú aceptados y entregar una copia a "
           "cada parte. Se recomienda revisión jurídica antes de su uso habitual.", note)
    d.para("<font name='Jost-M' color='#8a4f27'>MAJUMI BEACH CLUB</font>&nbsp;&nbsp;CIF B75858829&nbsp;&nbsp;·&nbsp;&nbsp;"
           "Paseo Marítimo Antonio Banderas, 17, 29004 Málaga, España&nbsp;&nbsp;·&nbsp;&nbsp;Tel.: 686 118 592"
           "&nbsp;&nbsp;·&nbsp;&nbsp;gerencia@majumibeach.com", note)
    d.y -= 2.4 * mm
    d.signatures()
    if d.y < BOTTOM - 2 * mm:
        print("AVISO: las firmas se salen de la página", d.y / mm)
    return d.save(total)


n = build(OUT, 2)
if n != 2:
    build(OUT, n)
print("pages", n)
