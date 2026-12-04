export const dishes = [
  {
    name: ['Doble', 'caliu'], cents: 1390, theme: 'ember',
    cut: { ca: 'Vedella a la planxa', es: 'Vacuno a la plancha' },
    description: { ca: 'Dues peces fines de vedella es dauren a la planxa. El cheddar es fon sobre la carn i la ceba caramel·litzada hi posa el toc dolç.', es: 'Dos piezas finas de vacuno se doran a la plancha. El cheddar se funde sobre la carne y la cebolla caramelizada le da el toque dulce.' },
    ingredients: { ca: ['Pa de brioix', 'Doble smash de vedella', 'Cheddar', 'Ceba caramel·litzada'], es: ['Pan de brioche', 'Doble smash de vacuno', 'Cheddar', 'Cebolla caramelizada'] },
    allergens: { ca: 'Gluten, llet', es: 'Gluten, leche' },
  },
  {
    name: ['Lima', 'cruixent'], cents: 1250, theme: 'lime',
    cut: { ca: 'Pollastre cruixent', es: 'Pollo crujiente' },
    description: { ca: 'El pollastre cruix al primer mos. La col tallada ben fina, els cogombrets i la maionesa de llima hi aporten frescor.', es: 'El pollo cruje al primer bocado. La col cortada muy fina, los pepinillos y la mayonesa de lima le aportan frescura.' },
    ingredients: { ca: ['Pa tendre', 'Pollastre cruixent', 'Amanida de col', 'Cogombrets', 'Maionesa de llima'], es: ['Pan tierno', 'Pollo crujiente', 'Ensalada de col', 'Pepinillos', 'Mayonesa de lima'] },
    allergens: { ca: 'Gluten, ou', es: 'Gluten, huevo' },
  },
  {
    name: ['Fum', 'de bosc'], cents: 1290, theme: 'forest',
    cut: { ca: 'Portobello a la brasa', es: 'Portobello a la brasa' },
    description: { ca: 'Un portobello sencer passa per la graella fins que agafa el gust de la brasa. El servim amb formatge fumat i un grapat de ruca fresca.', es: 'Un portobello entero pasa por la parrilla hasta tomar el sabor de la brasa. Lo servimos con queso ahumado y un puñado de rúcula fresca.' },
    ingredients: { ca: ['Pa torrat', 'Portobello a la brasa', 'Formatge fumat', 'Ruca'], es: ['Pan tostado', 'Portobello a la brasa', 'Queso ahumado', 'Rúcula'] },
    allergens: { ca: 'Gluten, llet', es: 'Gluten, leche' },
  },
] as const;
