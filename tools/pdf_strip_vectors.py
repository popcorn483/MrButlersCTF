import pikepdf, sys
src, dst = sys.argv[1], sys.argv[2]
pdf = pikepdf.open(src)
for page in pdf.pages:
    xo = page.Resources.get('/XObject', {})
    imgs = {k for k in xo.keys() if xo[k].get('/Subtype') == '/Image'}
    ops = pikepdf.parse_content_stream(page)
    keep = []
    for operands, op in ops:
        o = str(op)
        if o in ('q', 'Q', 'cm', 'gs'): keep.append((operands, op))
        elif o == 'Do' and str(operands[0]) in imgs: keep.append((operands, op))
    page.Contents = pdf.make_stream(pikepdf.unparse_content_stream(keep))
pdf.save(dst)
