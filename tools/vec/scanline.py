# print a wall line's make-up along its length: python3 scanline.py part lv axis(x|z) pos from to [half_width]
import numpy as np,cv2,sys
pid,lv,ax=sys.argv[1],sys.argv[2],sys.argv[3]; pos,a,b=map(float,sys.argv[4:7]); hw=float(sys.argv[7]) if len(sys.argv)>7 else 0.4
z=np.load('/home/claude/plans/out/%s_%s.npz'%(pid,lv)); X0=float(z['X0']); Z0=float(z['Z0']); R=float(z['res'])
img=cv2.imread('/home/claude/plans/out/%s_%s.jpg'%(pid,lv)); mx=img.max(2)
for t in np.arange(a,b,0.1):
    if ax=='x':   # line at x=pos running along z
        j=int((t-Z0)/R); row=mx[j,int((pos-hw-X0)/R):int((pos+hw-X0)/R)]
    else:
        i=int((t-X0)/R); row=mx[int((pos-hw-Z0)/R):int((pos+hw-Z0)/R),i]
    print('%6.1f'%t, ''.join('#' if v<110 else ('.' if v>235 else '-') for v in row))
