# le vin garde sa teinte rubis : là où une fine couche tire sur le rose, moins de bleu et un ton plus profond
import numpy as np
def rubis(s, force=1.):   # s : image finie, 0 à 1
    r, g, b = s[...,0], s[...,1], s[...,2]; m = np.clip((r-np.maximum(g, b))/np.maximum(r, .05)*3-.6, 0, 1)*np.clip((b-g)/np.maximum(r, .05)*4, 0, 1)*force   # rouge, avec plus de bleu que de vert
    exces = np.maximum(b-(.10*r+.7*g), 0); o = s.copy(); o[...,2] = b-m*exces*.9; o[...,0] = r-m*exces*.75; return o
