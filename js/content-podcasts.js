/* Podcasts · transcripciones tomadas de tus páginas de Notion (ingles / Concentra).
   Los audios van en media/podcasts/ con el MISMO nombre que tienen en Notion. */
window.PODCASTS = [
  {
    id: 'p1', topic: 'flotacion', n: 1,
    title: 'Froth Flotation Fundamentals',
    es: 'Fundamentos de flotación por espuma',
    audio: 'media/podcasts/Frothers_Particles_and_Flotation_Circuit_Flow.m4a',
    paragraphs: [
      ['A', 'This is the brief on froth flotation fundamentals in mineral processing.'],
      ['B', "We're diving into how valuable minerals are separated from crushed rock using, you know, just air bubbles. It's all about balancing physics and chemistry to extract maximum value in the plant. First, you gotta know that tiny chemical changes can have a massive physical impact. The key to recovery speed is something called bubble surface area flux, basically the total bubble area moving through the cell."],
      ['B', 'You can boost this like crazy by adding just parts per million of a frother. This simple step shrinks bubbles from 4 millimeters down to 1, giving you a 16-fold boost in surface area and dramatically speeding things up. Second, particle size is often the biggest headache. See, the really fine particles, smaller than 20 micrometers, they lack the inertia to even collide with the bubbles. Then you have the coarse particles.'],
      ['B', "They collide easily, but just don't stick well. They get knocked off by turbulence. The fix for that coarse material is often simple. Just increase the collector dosage to make them as water repellent as possible. Finally, the circuit design itself is what boosts your separation quality. A single, fully mixed cell, that actually gives you the worst results. But arranging cells in a series, like a bank, is way better because it creates an orderly process that engineers call \"plug flow\" that gives you much tighter control, which is exactly what you want."],
      ['B', 'So from trace chemicals creating massive leverage to banking cells for ideal flow, high performance recovery is all about manipulating physics for maximum separation.']
    ],
    vocab: [
      ['brief', 'resumen (sustantivo) · breve (adjetivo)'], ['frother', 'espumante'], ['collector dosage', 'dosis de colector'],
      ['bubble surface area flux', 'flujo de área superficial de burbujas'], ['to shrink', 'reducir de tamaño'], ['16-fold boost', 'aumento de 16 veces'],
      ['to lack', 'carecer de'], ['to stick well', 'adherirse bien'], ['to get knocked off', 'ser desprendido'], ['coarse / fine', 'grueso / fino'],
      ['water repellent', 'repelente al agua (hidrofóbico)'], ['bank of cells', 'banco de celdas'], ['plug flow', 'flujo pistón'], ['trace chemicals', 'químicos en trazas']
    ]
  },
  {
    id: 'p2', topic: 'wemco', n: 2,
    title: 'WEMCO Flotation Cell',
    es: 'Funcionamiento de una celda WEMCO',
    audio: 'media/podcasts/How_WEMCO_Flotation_Cells_Draw_Air.m4a',
    paragraphs: [
      ['A', 'This is the brief on the WEMCO flotation cell. This machine successfully mixes air and liquid to separate minerals, but it does it entirely without an external air blower.'],
      ['A', "First, let's make the explanation as clear as possible."],
      ['A', 'The explanation is simple: the rotor moves the liquid. This rotating part spins it to create a whirlpool, called a vortex. So the liquid is moving, but how does that actually bring the air down into the machine? Second, the vortex develops a low-pressure region in the center of the liquid. That connects to the air inlet, known as the standpipe. The pressure difference draws air into the cell. That simply means it pulls air inside.'],
      ['A', "Exactly. Air gets drawn into the cell. Finally, the integrated mechanism takes over. That's the whole unit, not just the rotor. The air is pulled into the liquid. A stationary part surrounding the rotor, called the disperser, abruptly mixes and disperses it into fine bubbles. Air gets drawn into the cell because the moving liquid creates a pressure difference, not because of a blower. What draws air into the cell?"]
    ],
    vocab: [
      ['air blower', 'soplador de aire'], ['rotor', 'rotor (parte giratoria)'], ['to spin', 'hacer girar'], ['whirlpool / vortex', 'remolino / vórtice'],
      ['low-pressure region', 'zona de baja presión'], ['air inlet', 'entrada de aire'], ['standpipe', 'tubo vertical de aire (standpipe)'],
      ['to draw air in', 'aspirar aire'], ['stationary', 'fijo, estacionario'], ['disperser', 'dispersor'], ['to take over', 'tomar el control, encargarse']
    ]
  },
  {
    id: 'p3', topic: 'conminucion', n: 3,
    title: 'Crushing and Grinding Circuits',
    es: 'Circuitos de chancado y molienda',
    audio: 'media/podcasts/How_Crushing_and_Grinding_Circuits_Work.m4a',
    paragraphs: [
      ['A', 'This is the brief on conventional crushing and grinding circuits.'],
      ['A', "We're going to explore turning massive rocks into fine particles, which is absolutely perfect for you as a metallurgy student learning English."],
      ['A', 'First, how we actually reduce the particle size. We start with run of mine or ROM, literally the raw rock straight from the mine. We use a sequence, primary, secondary and tertiary crushing and then primary and secondary grinding. Crushing squeezes rock against rigid surfaces, kind of like a nutcracker. Grinding, on the other hand, uses loose tumbling media, like rubbing stones together to make powder. Crucially, the product size of one stage becomes the feed material for the next.'],
      ['A', 'Second, measuring all this. We use F80 and P80.'],
      ['A', 'F80 is the size where 80% of the feed material mass passes through a screen. P80 is where 80% of the product mass passes through. Why 80%? Well, ores are super messy, so 80% gives us a really reliable average. If your F80 is 100 millimeters and your P80 is 25, you just divide 100 by 25. Your reduction ratio is 4. Finally, let\'s talk energy. The bond work index indicates a material\'s resistance to breaking, measured in kWh/m3. In this model, energy depends on this index, plus your F80 and P80.'],
      ['A', "Because ideal sizes depend entirely on your specific ore, we must reduce the particle size just enough for downstream separation, like flotation or leaching. To recap, we sequence ROM through crushing and grinding, measure with F80 and P80, and balance energy for downstream separation. Mastering size reduction is the key to unlocking the mineral's value, so what happens to the energy needed if your P80 gets much smaller?"]
    ],
    note: 'Ojo: el audio dice "kWh/m3", pero el Work Index de Bond se expresa en kWh por tonelada (kWh/t).',
    vocab: [
      ['run of mine (ROM)', 'mineral tal cual sale de la mina'], ['crushing', 'chancado'], ['grinding', 'molienda'], ['to squeeze', 'apretar, comprimir'],
      ['nutcracker', 'cascanueces'], ['tumbling media', 'medios de molienda que ruedan (bolas)'], ['feed / product', 'alimentación / producto'],
      ['screen', 'harnero, malla'], ['reduction ratio', 'razón de reducción'], ['work index', 'índice de trabajo'], ['downstream', 'aguas abajo, etapa posterior'],
      ['leaching', 'lixiviación'], ['messy', 'desordenado, heterogéneo']
    ]
  }
];
window.TOPICS = { flotacion: 'Flotación por espuma', wemco: 'Celda WEMCO', conminucion: 'Chancado y molienda', mixto: 'Mixto' };
