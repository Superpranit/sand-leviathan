from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.units import cm
from pathlib import Path
root=Path(__file__).resolve().parents[1]/'print'
w,h=30*cm,40*cm
doc=Canvas(str(root/'Vardaan-30x40cm.pdf'),pagesize=(w,h))
doc.setTitle('Vardaan | The Desert Calls')
doc.drawImage(str(root/'Vardaan.jpg'),0,0,w,h)
doc.showPage()
doc.save()
