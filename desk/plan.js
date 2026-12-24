// The floor plan, measured from photos. Metres. x runs right along the window wall from the left wall,
// z runs from the window wall into the room, y is up. ry turns an object that faces +z.
export const TOP=.75; // height of both desks
export const ROOM={x1:3.15,z1:6.2,h:2.77,beamL:{w:.35,y:2.30},beamW:{d:.83,y:2.30},skirting:.055};
// The opening in the wall, and the clear glass inside the frame (measured in two photos, good to about 5 mm).
export const WIN={x0:.119,x1:1.645,y0:.897,y1:2.1155,panes:[[.2025,.5185],[.620,1.144],[1.2455,1.5615]],glassY:[.957,2.0645]};
export const DESKS={window:{x0:0,x1:1.195,z0:0,z1:.535},side:{x0:0,x1:.54,z0:.54,z1:1.543}};
export const RUGS={grey:{x0:.04,x1:2.16,z0:.16,z1:1.72},green:{x0:1.256,x1:2.96,z0:1.70,z1:4.05}};
// name: [x, y, z, ry]. Things stand on their own origin: the middle of their footprint, at the bottom.
export const PLACE={
  shelf:[1.403,0,.148,0],printer:[1.40,1.06,.19,0],garland:[1.735,1.02,.004,0],
  officechair:[.824,0,1.069,.96],diningchairA:[2.03,0,2.0,1.5],diningchairB:[1.90,0,2.76,1.72],table:[2.61,0,2.51,0],
  floorlamp:[.19,0,1.588,0],desklamp:[1.05,TOP,.13,0],filebox:[.25,TOP,.11,0],
  laptop:[.312,TOP,.89,Math.PI/2-.08],perfume:[.0195,TOP,1.422,Math.PI/2],
  ac:[2.05,1.705,0,0],fan:[1.86,0,.47,.12],blind:[.89,2.09,.05,0],
  coatrack:[2.40,0,.2,0],suitcase:[2.13,0,.25,0],laundry:[2.43,0,.53,0],wardrobe:[2.865,0,.98,-Math.PI/2],
  bed:[.62,0,5.15,0],door:[2.42,0,6.2,Math.PI]
};
export const SEAT={eye:[.86,1.18,1.06]}; // eyes when sitting on the chair
