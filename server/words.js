'use strict';

// Categorized English word bank — curated to be fun, visual, and drawable!
const ENGLISH_CATEGORIES = {
  Animals: [
    'cat', 'dog', 'elephant', 'giraffe', 'penguin', 'dolphin', 'butterfly', 'octopus', 'kangaroo',
    'squirrel', 'crocodile', 'flamingo', 'hedgehog', 'jellyfish', 'peacock', 'raccoon', 'turtle',
    'lobster', 'shark', 'whale', 'zebra', 'monkey', 'panda', 'parrot', 'spider', 'snail', 'owl',
    'chicken', 'rabbit', 'camel', 'koala', 'bat', 'bee', 'crab', 'duck', 'frog', 'goat', 'horse',
    'lion', 'mouse', 'pig', 'sheep', 'snake', 'tiger', 'wolf', 'bear', 'deer', 'fox', 'eagle',
    'dinosaur', 'dragon', 'unicorn', 'fish', 'goldfish', 'starfish', 'seahorse', 'stingray', 'seal',
    'walrus', 'otter', 'beaver', 'skunk', 'hippo', 'rhino', 'gorilla', 'chimpanzee', 'sloth',
    'llama', 'alpaca', 'donkey', 'cow', 'bull', 'rooster', 'turkey', 'swan', 'goose', 'pelican',
    'toucan', 'woodpecker', 'hummingbird', 'pigeon', 'crow', 'hawk', 'falcon', 'vulture', 'ostrich',
    'kiwi', 'chameleon', 'iguana', 'gecko', 'lizard', 'cobra', 'python', 'toad', 'tadpole', 'salamander',
    'ladybug', 'ant', 'beetle', 'grasshopper', 'dragonfly', 'caterpillar', 'mosquito', 'fly', 'moth',
    'firefly', 'scorpion', 'worm', 'shrimp', 'squid', 'clam', 'oyster', 'hamster', 'guinea pig',
    'chinchilla', 'ferret', 'hedgehog', 'porcupine', 'armadillo', 'platypus', 'bat', 'badger', 'panther',
    'cheetah', 'leopard', 'jaguar', 'polar bear', 'reindeer', 'moose', 'buffalo', 'bison', 'hyena',
    'jackal', 'meerkat', 'lemur', 'yak', 'coyote', 'pug', 'poodle', 'bulldog', 'corgi', 'dalmatian',
  ],
  'Food & Drink': [
    'pizza', 'burger', 'sandwich', 'sushi', 'taco', 'donut', 'cupcake', 'pancake', 'waffle',
    'ice cream', 'popcorn', 'pretzel', 'spaghetti', 'cheese', 'apple', 'banana', 'strawberry',
    'watermelon', 'pineapple', 'avocado', 'broccoli', 'carrot', 'mushroom', 'onion', 'pumpkin',
    'cherry', 'lemon', 'grape', 'cookie', 'chocolate', 'lollipop', 'coffee', 'lemonade', 'milkshake',
    'hot dog', 'french fries', 'bacon', 'egg', 'bread', 'cake', 'pie', 'soup', 'salad', 'croissant',
    'burrito', 'noodles', 'pear', 'peach', 'coconut', 'orange', 'lime', 'blueberry', 'raspberry',
    'blackberry', 'mango', 'papaya', 'kiwi', 'plum', 'fig', 'pomegranate', 'tomato', 'potato',
    'corn', 'pepper', 'chili', 'cucumber', 'eggplant', 'garlic', 'lettuce', 'cabbage', 'peas',
    'celery', 'radish', 'turnip', 'spinach', 'asparagus', 'peanut', 'almond', 'walnut', 'chestnut',
    'steak', 'sausage', 'meatball', 'chicken wing', 'fried egg', 'toast', 'bagel', 'muffin',
    'biscuit', 'brownie', 'cheesecake', 'ice pop', 'popsicle', 'candy', 'candy cane', 'gummy bear',
    'marshmallow', 'cotton candy', 'honey', 'jam', 'butter', 'yogurt', 'cereal', 'oatmeal', 'rice',
    'ramen', 'dumpling', 'lasagna', 'ravioli', 'macaroni', 'kebab', 'quesadilla', 'nachos', 'salsa',
    'guacamole', 'pickle', 'olive', 'tea', 'boba tea', 'smoothie', 'hot chocolate', 'soda', 'juice',
    'milk', 'water bottle', 'coconut water', 'birthday cake', 'wedding cake', 'gingerbread', 'cinnamon roll',
  ],
  Objects: [
    'umbrella', 'glasses', 'backpack', 'scissors', 'hammer', 'wrench', 'paintbrush', 'pencil',
    'notebook', 'camera', 'headphones', 'guitar', 'piano', 'trumpet', 'drum', 'violin', 'microphone',
    'telescope', 'microscope', 'compass', 'hourglass', 'clock', 'candle', 'lantern', 'flashlight',
    'key', 'lock', 'mirror', 'toothbrush', 'soap', 'bucket', 'broom', 'shovel', 'ladder', 'wheel',
    'magnet', 'battery', 'lightbulb', 'balloon', 'kite', 'present', 'trophy', 'crown', 'diamond',
    'ring', 'watch', 'wallet', 'envelope', 'book', 'map', 'chair', 'table', 'lamp', 'couch', 'bed',
    'pillow', 'blanket', 'teapot', 'spoon', 'fork', 'knife', 'bottle', 'helmet', 'sword', 'shield',
    'anchor', 'dice', 'domino', 'puzzle', 'yo-yo', 'whistle', 'bell', 'mug', 'cup', 'plate', 'bowl',
    'pan', 'pot', 'kettle', 'toaster', 'blender', 'fridge', 'oven', 'microwave', 'fan', 'iron',
    'vacuum', 'mop', 'sponge', 'towel', 'comb', 'hairbrush', 'perfume', 'lipstick', 'razor', 'bandage',
    'syringe', 'thermometer', 'stethoscope', 'briefcase', 'suitcase', 'purse', 'coin', 'piggy bank',
    'safe', 'padlock', 'chain', 'rope', 'hook', 'nail', 'screw', 'screwdriver', 'saw', 'axe', 'drill',
    'pliers', 'tape', 'glue', 'ruler', 'eraser', 'crayon', 'marker', 'palette', 'easel', 'chalk',
    'globe', 'newspaper', 'magazine', 'letter', 'stamp', 'clipboard', 'calendar', 'ticket', 'flag',
    'sign', 'traffic light', 'mailbox', 'trash can', 'basket', 'crate', 'barrel', 'vase', 'flowerpot',
    'alarm clock', 'stopwatch', 'megaphones', 'megaphone', 'binoculars', 'magnifying glass', 'wand',
    'boomerang', 'slingshot', 'bow and arrow', 'spear', 'cannon', 'bomb', 'firecracker', 'teddy bear',
    'doll', 'rubber duck', 'pinwheel', 'spinning top', 'frisbee', 'marbles', 'snow globe', 'hourglass',
  ],
  Nature: [
    'sun', 'moon', 'star', 'cloud', 'rainbow', 'lightning', 'tornado', 'volcano', 'mountain',
    'waterfall', 'island', 'desert', 'cactus', 'forest', 'flower', 'rose', 'sunflower', 'tulip',
    'palm tree', 'pine tree', 'tree', 'leaf', 'acorn', 'feather', 'shell', 'snowflake', 'snowman',
    'campfire', 'cave', 'river', 'ocean', 'beach', 'wave', 'cliff', 'glacier', 'sunrise', 'sunset',
    'eclipse', 'rain', 'raindrop', 'storm', 'hurricane', 'fog', 'wind', 'fire', 'flame', 'smoke',
    'ice', 'icicle', 'puddle', 'pond', 'lake', 'swamp', 'jungle', 'meadow', 'valley', 'canyon',
    'hill', 'rock', 'boulder', 'pebble', 'crystal', 'gemstone', 'sand', 'sandcastle', 'coral',
    'seaweed', 'lily pad', 'daisy', 'lavender', 'lotus', 'dandelion', 'clover', 'bamboo', 'fern',
    'bush', 'hedge', 'vine', 'branch', 'log', 'stump', 'roots', 'seed', 'sprout', 'pinecone',
    'moss', 'ivy', 'oak tree', 'maple leaf', 'palm leaf', 'cherry blossom', 'water lily', 'bonfire',
  ],
  Vehicles: [
    'bicycle', 'motorcycle', 'skateboard', 'scooter', 'airplane', 'helicopter', 'rocket', 'spaceship',
    'submarine', 'sailboat', 'pirate ship', 'cruise ship', 'canoe', 'train', 'tractor', 'ambulance',
    'fire truck', 'police car', 'taxi', 'bus', 'hot air balloon', 'parachute', 'bulldozer',
    'roller coaster', 'car', 'truck', 'ferry', 'van', 'jeep', 'limousine', 'race car', 'sports car',
    'pickup truck', 'dump truck', 'garbage truck', 'ice cream truck', 'forklift', 'crane', 'excavator',
    'snowplow', 'tugboat', 'yacht', 'speedboat', 'jet ski', 'kayak', 'raft', 'gondola', 'blimp',
    'glider', 'fighter jet', 'seaplane', 'drone', 'ufo', 'hovercraft', 'monorail', 'tram', 'subway',
    'cable car', 'sled', 'sleigh', 'wheelbarrow', 'stroller', 'shopping cart', 'segway', 'unicycle',
    'tricycle', 'golf cart', 'rickshaw', 'tank', 'steam engine', 'school bus', 'double decker',
  ],
  'Places & Buildings': [
    'castle', 'lighthouse', 'windmill', 'pyramid', 'igloo', 'tent', 'treehouse', 'bridge',
    'skyscraper', 'library', 'hospital', 'school', 'museum', 'stadium', 'aquarium', 'bakery',
    'cinema', 'airport', 'harbor', 'barn', 'cabin', 'church', 'prison', 'circus', 'fountain',
    'statue', 'house', 'fence', 'garden', 'farm', 'windmill', 'silo', 'garage', 'shed', 'greenhouse',
    'cottage', 'mansion', 'palace', 'tower', 'clock tower', 'bell tower', 'temple', 'mosque', 'pagoda',
    'ruins', 'colosseum', 'arch', 'tunnel', 'dam', 'pier', 'dock', 'boardwalk', 'playground', 'park',
    'zoo', 'safari', 'campground', 'amusement park', 'ferris wheel', 'water park', 'pool', 'beach',
    'desert island', 'oasis', 'mine', 'factory', 'warehouse', 'gas station', 'diner', 'cafe', 'restaurant',
    'hotel', 'bank', 'post office', 'fire station', 'police station', 'courthouse', 'marketplace', 'mall',
    'bakery', 'bookstore', 'barbershop', 'gym', 'bowling alley', 'stage', 'theater', 'maze', 'well',
  ],
  Clothing: [
    'hat', 'cowboy hat', 'top hat', 'beanie', 'scarf', 'gloves', 'mittens', 'boots', 'sneakers',
    'flip flops', 'sunglasses', 'bowtie', 'necktie', 'dress', 'jacket', 'sweater', 'jeans',
    'shorts', 'swimsuit', 'apron', 'cape', 'mask', 'pirate patch', 'socks', 'belt', 't-shirt',
    'shirt', 'hoodie', 'coat', 'raincoat', 'vest', 'suit', 'tuxedo', 'skirt', 'overalls', 'pajamas',
    'bathrobe', 'kimono', 'poncho', 'bikini', 'shoe', 'high heel', 'sandal', 'slipper', 'roller skate',
    'ice skate', 'cap', 'baseball cap', 'beret', 'fedora', 'sombrero', 'turban', 'visor', 'earmuffs',
    'headband', 'bandana', 'earring', 'necklace', 'bracelet', 'tiara', 'watch', 'button', 'zipper',
    'pocket', 'shoelace', 'umbrella', 'handbag', 'clown shoes', 'wizard hat', 'santa hat', 'party hat',
  ],
  'Sports & Hobbies': [
    'soccer', 'basketball', 'baseball', 'tennis', 'volleyball', 'bowling', 'golf', 'hockey',
    'boxing', 'surfing', 'skiing', 'snowboarding', 'skating', 'archery', 'fishing', 'camping',
    'swimming', 'climbing', 'dancing', 'juggling', 'yoga', 'chess', 'darts', 'billiards', 'karate',
    'badminton', 'table tennis', 'cricket', 'rugby', 'football', 'wrestling', 'fencing', 'gymnastics',
    'diving', 'kayaking', 'rafting', 'sailing', 'hiking', 'biking', 'running', 'hurdles', 'weightlifting',
    'skateboarding', 'parkour', 'ping pong', 'checkers', 'dominoes', 'playing cards', 'origami',
    'knitting', 'sewing', 'gardening', 'painting', 'drawing', 'pottery', 'cooking', 'baking', 'singing',
    'karaoke', 'photography', 'birdwatching', 'stargazing', 'magic trick', 'puppet', 'kiting',
    'jump rope', 'hula hoop', 'trampoline', 'seesaw', 'swing', 'slide', 'sandbox', 'hopscotch',
    'treasure hunt', 'boomerang', 'tug of war', 'relay race', 'medal', 'scoreboard', 'whistle', 'goal',
  ],
  'People & Fantasy': [
    'astronaut', 'pirate', 'ninja', 'wizard', 'witch', 'vampire', 'ghost', 'zombie', 'mummy',
    'robot', 'alien', 'mermaid', 'knight', 'king', 'queen', 'clown', 'chef', 'doctor', 'firefighter',
    'detective', 'cowboy', 'superhero', 'scarecrow', 'genie', 'fairy', 'elf', 'dwarf', 'giant',
    'ogre', 'goblin', 'troll', 'werewolf', 'frankestein', 'frankenstein', 'skeleton', 'angel', 'cupid',
    'princess', 'prince', 'jester', 'samurai', 'viking', 'gladiator', 'pharaoh', 'explorer', 'farmer',
    'pilot', 'sailor', 'captain', 'soldier', 'spy', 'magician', 'acrobat', 'juggler', 'dancer',
    'ballerina', 'singer', 'musician', 'artist', 'scientist', 'teacher', 'baker', 'carpenter',
    'plumber', 'mechanic', 'gardener', 'lifeguard', 'referee', 'coach', 'judge', 'nurse', 'dentist',
    'cyclops', 'centaur', 'phoenix', 'griffin', 'pegasus', 'yeti', 'bigfoot', 'monster', 'baby',
    'snowman', 'snow angel', 'gingerbread man', 'scarecrow', 'nutcracker', 'leprechaun', 'santa claus',
  ],
  'Tech & Space': [
    'laptop', 'keyboard', 'computer mouse', 'smartphone', 'tablet', 'controller', 'joystick',
    'television', 'radio', 'speaker', 'satellite', 'antenna', 'printer', 'usb', 'wifi', 'email',
    'emoji', 'headset', 'webcam', 'monitor', 'microphone', 'router', 'charger', 'cable', 'microchip',
    'circuit', 'battery', 'solar panel', 'wind turbine', 'laser', 'hologram', 'vr headset', 'smartwatch',
    'planet', 'saturn', 'jupiter', 'mars', 'earth', 'venus', 'mercury', 'neptune', 'pluto', 'sun',
    'moon', 'crescent moon', 'asteroid', 'comet', 'meteor', 'shooting star', 'galaxy', 'black hole',
    'nebula', 'constellation', 'orbit', 'space station', 'lunar rover', 'rocket ship', 'alien planet',
    'astronaut helmet', 'space suit', 'launch pad', 'eclipse', 'milky way', 'barcode', 'qr code',
    'pixel', 'cursor', 'download', 'folder', 'battery pack', 'flashlight', 'radar', 'sonar', 'compass',
  ],
  'Fun & Symbols': [
    'smile', 'wink', 'sleeping', 'running', 'jumping', 'flying', 'crying', 'laughing', 'heart',
    'broken heart', 'music note', 'treble clef', 'footprint', 'fingerprint', 'handshake', 'high five',
    'birthday', 'party', 'fireworks', 'treasure', 'treasure map', 'magic', 'dream', 'shadow', 'bubble',
    'spiderweb', 'confetti', 'pinata', 'gift', 'ribbon', 'bow', 'confetti cannon', 'trophy', 'medal',
    'thumbs up', 'peace sign', 'question mark', 'exclamation', 'infinity', 'yin yang', 'lightning bolt',
    'sparkle', 'skull', 'crossbones', 'ghost', 'jack o lantern', 'christmas tree', 'wreath', 'candy cane',
    'stocking', 'easter egg', 'heart balloon', 'love letter', 'time machine', 'portal', 'magnet',
    'compass rose', 'domino', 'hourglass', 'dreamcatcher', 'lucky clover', 'horseshoe', 'wishbone',
  ],
};

// Fix typo if present
ENGLISH_CATEGORIES['People & Fantasy'] = ENGLISH_CATEGORIES['People & Fantasy'].filter((w) => w !== 'frankestein');

const WORD_TO_CATEGORY = new Map();
const allEnglish = [];
for (const [cat, words] of Object.entries(ENGLISH_CATEGORIES)) {
  const unique = [...new Set(words.map((w) => w.trim().toLowerCase()).filter(Boolean))];
  ENGLISH_CATEGORIES[cat] = unique;
  for (const w of unique) {
    if (!WORD_TO_CATEGORY.has(w)) {
      WORD_TO_CATEGORY.set(w, cat);
    }
    allEnglish.push(w);
  }
}

const WORD_BANKS = {
  English: [...new Set(allEnglish)],
  Spanish: [
    'gato', 'perro', 'elefante', 'jirafa', 'pinguino', 'delfin', 'mariposa', 'pulpo', 'canguro',
    'leon', 'tigre', 'oso', 'lobo', 'zorro', 'conejo', 'tortuga', 'serpiente', 'rana', 'pato',
    'aguila', 'buho', 'loro', 'ballena', 'tiburon', 'cangrejo', 'abeja', 'arana', 'caracol',
    'unicornio', 'dragon', 'dinosaurio', 'pizza', 'hamburguesa', 'taco', 'burrito', 'helado',
    'manzana', 'platano', 'sandia', 'fresa', 'naranja', 'limon', 'uva', 'cereza', 'pina', 'zanahoria',
    'broccoli', 'tomate', 'patata', 'cebolla', 'calabaza', 'huevo', 'pan', 'queso', 'pastel',
    'galleta', 'chocolate', 'cafe', 'te', 'leche', 'palomitas', 'paraguas', 'gafas', 'mochila',
    'tijeras', 'martillo', 'pincel', 'lapiz', 'cuaderno', 'camara', 'auriculares', 'guitarra',
    'piano', 'tambor', 'violin', 'microfono', 'telescopio', 'reloj', 'vela', 'linterna', 'llave',
    'candado', 'espejo', 'cepillo', 'jabon', 'cubo', 'escoba', 'pala', 'escalera', 'iman', 'bombilla',
    'globo', 'cometa', 'regalo', 'trofeo', 'corona', 'diamante', 'anillo', 'espada', 'escudo',
    'ancla', 'dado', 'libro', 'mapa', 'silla', 'mesa', 'lampara', 'sofa', 'cama', 'almohada',
    'sol', 'luna', 'estrella', 'nube', 'arcoiris', 'rayo', 'tornado', 'volcan', 'montana', 'cascada',
    'isla', 'desierto', 'cactus', 'bosque', 'flor', 'rosa', 'girasol', 'palmera', 'arbol', 'hoja',
    'nieve', 'muneco de nieve', 'hoguera', 'cueva', 'rio', 'oceano', 'playa', 'ola', 'fuego',
    'bicicleta', 'motocicleta', 'patineta', 'avion', 'helicoptero', 'cohete', 'nave espacial',
    'submarino', 'barco', 'barco pirata', 'tren', 'tractor', 'ambulancia', 'taxi', 'autobus',
    'coche', 'camion', 'castillo', 'faro', 'molino', 'piramide', 'iglu', 'tienda', 'puente',
    'hospital', 'escuela', 'museo', 'estadio', 'cine', 'aeropuerto', 'circo', 'fuente', 'casa',
    'sombrero', 'gorra', 'bufanda', 'guantes', 'botas', 'zapatillas', 'corbata', 'vestido', 'chaqueta',
    'futbol', 'baloncesto', 'beisbol', 'tenis', 'voleibol', 'golf', 'boxeo', 'surf', 'esqui',
    'pesca', 'camping', 'ajedrez', 'astronauta', 'pirata', 'ninja', 'mago', 'bruja', 'vampiro',
    'fantasma', 'zombi', 'robot', 'alien', 'sirena', 'caballero', 'rey', 'reina', 'payaso',
    'chef', 'doctor', 'bombero', 'detective', 'vaquero', 'superheroe', 'corazon', 'sonrisa',
    'musica', 'tesoro', 'fuegos artificiales', 'saturno', 'portatil', 'telefono', 'televisor',
  ],
  French: [
    'chat', 'chien', 'elephant', 'girafe', 'pingouin', 'dauphin', 'papillon', 'pieuvre', 'tortue',
    'requin', 'baleine', 'zebre', 'singe', 'panda', 'abeille', 'canard', 'grenouille', 'lion',
    'tigre', 'ours', 'loup', 'renard', 'lapin', 'serpent', 'aigle', 'hibou', 'perroquet', 'crabe',
    'araignee', 'escargot', 'dragon', 'licorne', 'dinosaure', 'pizza', 'burger', 'sandwich', 'sushi',
    'croissant', 'baguette', 'fromage', 'pomme', 'banane', 'fraise', 'pasteque', 'ananas', 'orange',
    'citron', 'cerise', 'carotte', 'tomate', 'oignon', 'citrouille', 'champignon', 'oeuf', 'pain',
    'gateau', 'cookie', 'chocolat', 'glace', 'cafe', 'the', 'lait', 'crepe', 'gaufre', 'popcorn',
    'parapluie', 'lunettes', 'sac a dos', 'ciseaux', 'marteau', 'pinceau', 'crayon', 'cahier',
    'camera', 'casque', 'guitare', 'piano', 'tambour', 'violon', 'micro', 'telescope', 'horloge',
    'bougie', 'lanterne', 'cle', 'cadenas', 'miroir', 'savon', 'seau', 'balai', 'pelle', 'echelle',
    'aimant', 'ampoule', 'ballon', 'cerf-volant', 'cadeau', 'trophee', 'couronne', 'diamant', 'bague',
    'epee', 'bouclier', 'ancre', 'de', 'livre', 'carte', 'chaise', 'table', 'lampe', 'canape', 'lit',
    'soleil', 'lune', 'etoile', 'nuage', 'arc-en-ciel', 'eclair', 'tornade', 'volcan', 'montagne',
    'cascade', 'ile', 'desert', 'cactus', 'foret', 'fleur', 'rose', 'tournesol', 'palmier', 'arbre',
    'neige', 'bonhomme de neige', 'feu de camp', 'grotte', 'riviere', 'ocean', 'plage', 'vague', 'feu',
    'velo', 'moto', 'skateboard', 'avion', 'helicoptere', 'fusee', 'sous-marin', 'bateau', 'train',
    'tracteur', 'ambulance', 'taxi', 'bus', 'voiture', 'camion', 'chateau', 'phare', 'moulin',
    'pyramide', 'igloo', 'tente', 'pont', 'hopital', 'ecole', 'musee', 'stade', 'cinema', 'maison',
    'chapeau', 'bonnet', 'echarpe', 'gants', 'botte', 'baskets', 'cravate', 'robe', 'veste', 'manteau',
    'football', 'basket', 'tennis', 'golf', 'boxe', 'surf', 'ski', 'peche', 'echecs', 'astronaute',
    'pirate', 'ninja', 'sorcier', 'sorciere', 'vampire', 'fantome', 'zombie', 'robot', 'alien',
    'sirene', 'chevalier', 'roi', 'reine', 'clown', 'chef', 'medecin', 'pompier', 'coeur', 'musique',
    'tresor', 'feu d artifice', 'saturne', 'ordinateur', 'telephone', 'television',
  ],
  German: [
    'katze', 'hund', 'elefant', 'giraffe', 'pinguin', 'delfin', 'schmetterling', 'krake', 'schildkrote',
    'hai', 'wal', 'zebra', 'affe', 'panda', 'biene', 'ente', 'frosch', 'lowe', 'maus', 'schwein',
    'tiger', 'bar', 'wolf', 'fuchs', 'hase', 'schlange', 'adler', 'eule', 'papagei', 'krabbe',
    'spinne', 'schnecke', 'drache', 'einhorn', 'dinosaurier', 'pizza', 'burger', 'sandwich', 'sushi',
    'brezel', 'kase', 'apfel', 'banane', 'erdbeere', 'wassermelone', 'ananas', 'orange', 'zitrone',
    'kirsche', 'karotte', 'tomate', 'zwiebel', 'kurbis', 'pilz', 'ei', 'brot', 'kuchen', 'keks',
    'schokolade', 'eis', 'kaffee', 'tee', 'milch', 'pfannkuchen', 'waffel', 'popcorn', 'regenschirm',
    'brille', 'rucksack', 'schere', 'hammer', 'pinsel', 'bleistift', 'heft', 'kamera', 'kopfhorer',
    'gitarre', 'klavier', 'trommel', 'geige', 'mikrofon', 'teleskop', 'uhr', 'kerze', 'laterne',
    'schlussel', 'schloss', 'spiegel', 'seife', 'eimer', 'besen', 'schaufel', 'leiter', 'magnet',
    'gluhbirne', 'luftballon', 'drachen', 'geschenk', 'pokal', 'krone', 'diamant', 'ring', 'schwert',
    'schild', 'anker', 'wurfel', 'buch', 'karte', 'stuhl', 'tisch', 'lampe', 'sofa', 'bett', 'kissen',
    'sonne', 'mond', 'stern', 'wolke', 'regenbogen', 'blitz', 'tornado', 'vulkan', 'berg', 'wasserfall',
    'insel', 'wuste', 'kaktus', 'wald', 'blume', 'rose', 'sonnenblume', 'palme', 'baum', 'blatt',
    'schnee', 'schneemann', 'lagerfeuer', 'hohle', 'fluss', 'ozean', 'strand', 'welle', 'feuer',
    'fahrrad', 'motorrad', 'skateboard', 'flugzeug', 'hubschrauber', 'rakete', 'u-boot', 'schiff',
    'zug', 'traktor', 'krankenwagen', 'taxi', 'bus', 'auto', 'lkw', 'schloss', 'leuchtturm', 'muhle',
    'pyramide', 'iglu', 'zelt', 'brucke', 'krankenhaus', 'schule', 'museum', 'stadion', 'kino', 'haus',
    'hut', 'mutze', 'schal', 'handschuhe', 'stiefel', 'turnschuhe', 'krawatte', 'kleid', 'jacke',
    'fussball', 'basketball', 'tennis', 'golf', 'boxen', 'surfen', 'ski', 'angeln', 'schach',
    'astronaut', 'pirat', 'ninja', 'zauberer', 'hexe', 'vampir', 'geist', 'zombie', 'roboter',
    'alien', 'meerjungfrau', 'ritter', 'konig', 'konigin', 'clown', 'koch', 'arzt', 'feuerwehrmann',
    'herz', 'musik', 'schatz', 'feuerwerk', 'saturn', 'laptop', 'handy', 'fernseher',
  ],
};

for (const lang of Object.keys(WORD_BANKS)) {
  WORD_BANKS[lang] = [...new Set(WORD_BANKS[lang])];
}

const CATEGORIES = ['All', ...Object.keys(ENGLISH_CATEGORIES)];
const LANGUAGES = Object.keys(WORD_BANKS);

function getWordCategory(word) {
  if (!word) return '';
  if (word.includes(' + ')) {
    const parts = word.split(' + ').map((p) => WORD_TO_CATEGORY.get(p.trim().toLowerCase()) || 'Combo');
    return parts[0] === parts[1] ? parts[0] : 'Combination';
  }
  return WORD_TO_CATEGORY.get(word.trim().toLowerCase()) || '';
}

function parseCustomWords(rawText) {
  if (typeof rawText !== 'string') return [];
  const parts = rawText
    .split(/[\n,;]+/)
    .map((w) => w.trim().replace(/[\u0000-\u001F\u007F]/g, '').slice(0, 32))
    .filter((w) => w.length >= 2);
  return [...new Set(parts)];
}

const { difficultyOfWord } = require('./utils');

function getWordPool(language, customWordsText, useCustomOnly, category = 'All', difficulty = 'all') {
  const custom = parseCustomWords(customWordsText);
  if (useCustomOnly && custom.length >= 1) {
    return custom;
  }
  let base;
  if (language === 'English' && category && category !== 'All' && ENGLISH_CATEGORIES[category]) {
    base = ENGLISH_CATEGORIES[category];
  } else {
    base = WORD_BANKS[language] || WORD_BANKS.English;
  }
  if (difficulty && difficulty !== 'all') {
    const filtered = base.filter((w) => difficultyOfWord(w) === difficulty);
    if (filtered.length >= 8) base = filtered;
  }
  if (custom.length > 0) {
    return [...new Set([...custom, ...base])];
  }
  return base;
}

function getSameCategoryWords(word, language = 'English', count = 8) {
  const clean = String(word || '').trim().toLowerCase();
  const baseWord = clean.includes(' + ') ? clean.split(' + ')[0].trim() : clean;
  const cat = WORD_TO_CATEGORY.get(baseWord);
  const source =
    language === 'English' && cat && ENGLISH_CATEGORIES[cat]
      ? ENGLISH_CATEGORIES[cat]
      : WORD_BANKS[language] || WORD_BANKS.English;
  const candidates = source.filter((w) => w.toLowerCase() !== clean && w.toLowerCase() !== baseWord);
  const out = [];
  const used = new Set();
  while (out.length < count && out.length < candidates.length) {
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    if (!used.has(pick)) {
      used.add(pick);
      out.push(pick);
    }
  }
  return out;
}

function pickWordChoices(pool, usedWords, count, gameMode, preferredSet = null) {
  const choices = [];
  const maxAttempts = 50;

  const pickSingle = (avoidSet) => {
    let available = pool.filter((w) => !avoidSet.has(w.toLowerCase()));
    if (available.length === 0) available = pool;
    // When a bot is choosing, strongly prefer words with handcrafted drawing recipes
    if (preferredSet && preferredSet.size > 0) {
      const preferred = available.filter((w) => preferredSet.has(w.toLowerCase()));
      if (preferred.length > 0 && Math.random() < 0.92) {
        return preferred[Math.floor(Math.random() * preferred.length)];
      }
    }
    return available[Math.floor(Math.random() * available.length)];
  };

  for (let i = 0; i < count; i++) {
    const avoid = new Set([...usedWords]);
    for (const c of choices) avoid.add(c.toLowerCase());

    if (gameMode === 'combination' && pool.length >= 2) {
      let attempt = 0;
      let combo = '';
      while (attempt < maxAttempts) {
        const w1 = pickSingle(avoid);
        const w2 = pickSingle(new Set([...avoid, w1.toLowerCase()]));
        combo = `${w1} + ${w2}`;
        if (!choices.includes(combo)) break;
        attempt++;
      }
      choices.push(combo);
    } else {
      choices.push(pickSingle(avoid));
    }
  }
  return choices;
}

module.exports = {
  WORD_BANKS,
  ENGLISH_CATEGORIES,
  CATEGORIES,
  LANGUAGES,
  getWordCategory,
  getSameCategoryWords,
  parseCustomWords,
  getWordPool,
  pickWordChoices,
};
