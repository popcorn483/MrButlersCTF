import math,sys
a=-0.3141592653589793; ca,sa=math.cos(a),math.sin(a)
for p in sys.argv[1:]:
    X,Z=map(float,p.split(',')); print(p,'->',round(X*ca-Z*sa,2),round(X*sa+Z*ca,2))
