"""Pre-implementation independent finite-chain derivation checks; no implemented-lab claim."""
import math
checks=0
for n in range(2,61):
 eigen=[]
 for p in range(n):
  v=[math.cos(p*math.pi*(j+.5)/n) for j in range(n)]
  actual=[v[0]-v[1]]+[2*v[j]-v[j-1]-v[j+1] for j in range(1,n-1)]+[v[-1]-v[-2]]
  lam=4*math.sin(p*math.pi/(2*n))**2
  assert max(abs(a-lam*b) for a,b in zip(actual,v))<1e-12,(n,p)
  if p:eigen.append(lam)
  else:assert max(abs(a) for a in actual)==0
  checks+=n
 # Pair-distance counting is independent of the spectral representation.
 pair_sum=sum(j-i for i in range(n) for j in range(i+1,n))/n**2
 closed=(n*n-1)/(6*n)
 spectral=sum(1/v for v in eigen)/n
 assert abs(pair_sum-closed)<1e-12
 assert abs(spectral-closed)<1e-11
 for p in range(1,n):
  norm=sum(math.cos(p*math.pi*(j+.5)/n)**2 for j in range(n))
  assert abs(norm-n/2)<1e-11
 assert abs(n*(1/n)**2-1/n)<1e-15 # independent bead-noise variance to centre-of-mass
print(f'Checked open chains N2–60: {checks} eigenvector components, finite pair/spectral coil-size identities and centre-of-mass noise scaling. Preparation evidence only.')
