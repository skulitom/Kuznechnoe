// Illustrative shelf labels and prices from the supplied reference displays.
// These describe the models, not current inventory or a price feed.
export const range = {
  juice: {
    mix: ['Мой', 'Мультифрукт', '#00b5e9', 69, 'mix'],
    apple: ['Мой', 'Яблоко', '#15aac9', 69, 'green'],
    cherry: ['Мой', 'Вишня-яблоко', '#08b5db', 69, 'cherryApple'],
    pear: ['Global Village', 'Груша', '#064623', 79, 'pear'],
    orange: ['Global Village', 'Апельсин', '#fff9ed', 94, 'orange'],
    passion: ['Global Village', 'Мультифрукт', '#fffaf1', 79, 'tropical'],
    tomato: ['Красная цена', 'ТОМАТ', '#fff6e3', 52, 'tomato'],
    redApple: ['Красная цена', 'ЯБЛОКО', '#fff9ef', 49, 'apple'],
    multi: ['Красная цена', 'МУЛЬТИФРУКТ', '#fff6e9', 52, 'mix'],
    good: ['Добрый', 'ВИТАМИН', '#0c562a', 95, 'mix'],
    mango: ['Добрый', 'Манго', '#fffdf0', 104, 'mango'],
    garden: ['Любимый', 'ЯБЛОКО', '#a9050a', 79, 'apple'],
    tropic: ['Любимый', 'ТРОПИЧЕСКИЙ МИКС', '#de1f0d', 79, 'tropical'],
    berry: ['Любимый', 'ЗЕМЛЯНИЧНОЕ ЛЕТО', '#d3220d', 79, 'strawberry'],
    kuban: ['Дары Кубани', 'ЯБЛОКО', '#fff3df', 89, 'green'],
    kubanRed: ['Дары Кубани', 'ВИШНЯ', '#fff3df', 89, 'cherry'],
    mors: ['Морс', 'из лесных ягод', '#edbfdd', 89, 'berries'],
    village: ['Global Village', 'Яблоко', '#123f31', 69, 'apple'],
    favorite: ['Любимый', '100% СОК', '#fffcf2', 89, 'apple'],
  },
  chips: {
    classic: ["Lay’s", 'Классические', '#ffce16', 99],
    crab: ["Lay’s", 'Краб', '#d21323', 99],
    onion: ["Lay’s", 'Сметана и лук', '#03914d', 99],
    cheese: ["Lay’s", 'Сыр', '#f27a09', 109],
    salt: ["Lay’s", 'Морская соль', '#69bde9', 99],
    bbq: ["Lay’s", 'Барбекю', '#2e2929', 109],
    lime: ["Lay’s", 'Лайм', '#accc2e', 99],
  },
  dip: {
    salsa: ['Dips', 'САЛЬСА', '#cf291a', 129],
    ranch: ['Dips', 'СОУС С СЫРОМ', '#15449b', 129],
  },
  sweets: {
    pie: ['Choco·Pie', 'Original', '#c11621', 104],
    banana: ['Choco·Pie', 'Banana', '#f1c426', 104],
    cocoa: ['Choco·Pie', 'Dark', '#184e3e', 114],
    oreo: ['OREO', 'Оригинальное', '#074ac2', 84],
    oreoMilk: ['OREO', 'Двойная начинка', '#007dc6', 94],
    jubilee: ['Юбилейное', 'Традиционное', '#d12323', 64],
    vanilla: ['Топлёное молоко', 'Печенье сахарное', '#f8c340', 69],
    tea: ['К чаю', 'Со сливками', '#fff2cf', 54],
    wafers: ['Яшкино', 'Вафли', '#922522', 89],
    chocolate: ['Яшкино', 'Шоколадное', '#51251b', 89],
  },
  beer: {
    bear: ['BEAR BEER', 'STRONG LAGER', '#171923', 74],
    baltic: ['БАЛТИКА', '9', '#952319', 39],
    hunt: ['ОХОТА', 'КРЕПКОЕ', '#cd3115', 39],
    krus: ['KRUŠOVICE', 'IMPERIAL', '#d5af52', 132],
    engelman: ['VOLFAS', 'ENGELMAN', '#f5efdc', 119],
    spaten: ['SPATEN', 'MÜNCHEN', '#faf4df', 119],
    heineken: ['Heineken', 'ORIGINAL', '#07632e', 60],
    carlsberg: ['Carlsberg', 'PILSNER', '#00733f', 65],
    kozel: ['Kozel', 'ČERNÝ', '#412619', 69],
    gus: ['Žatecký Gus', 'SVĚTLÝ', '#154433', 45],
    seven: ['БАЛТИКА', '7', '#a1bed6', 59],
    bud: ['Bud', 'ORIGINAL', '#f8f2e5', 54],
    tuborg: ['TUBORG', 'GREEN', '#175929', 50],
    cider: ['Somersby', 'APPLE CIDER', '#bed352', 89],
  },
  hanging: {
    peanuts: ['Ореховая роща', 'Арахис', '#ecd429', 49],
    toast: ['Воронцовские', 'Сухарики', '#96192a', 28],
    garlic: ['Воронцовские', 'Чеснок', '#2e731c', 28],
    cheesePuff: ['Сырные шарики', 'С паприкой', '#fff1c8', 39],
  },
}

// The same sauces, twist lids and juice spouts on the shelf and in hand.
export const dipFinish = {
  salsa: { filling: 0xb8301a, lid: 0xc3131e },
  ranch: { filling: 0xf0c25a, lid: 0x22449b },
}
export const juiceLid = key => ['pear', 'village'].includes(key) ? 0x136f34 : 0xf4f0e6

// Each line is one physical shelf, read left to right from the aisle.
// Adjacent facings belong to the same flavour, as in the reference rows.
export const displays = {
  juice: [
    [0.49, 'carton', 'redApple good mango favorite multi kubanRed'],
    [0.824, 'carton', 'village pear orange mors favorite favorite'],
    [1.158, 'carton', 'garden tropic berry kubanRed kuban'],
    [1.492, 'carton', 'tomato redApple multi good mango'],
    [1.826, 'carton', 'mix apple cherry pear orange passion'],
  ],
  snack: [
    [0.49, 'bag', 'classic bbq crab onion salt cheese'],
    [0.83, 'bag', 'onion crab cheese classic salt bbq'],
    [1.17, 'bag', 'salt cheese crab lime crab classic'],
    [1.51, 'jar', 'ranch ranch salsa salsa ranch salsa'],
    [1.694, 'bag', 'bbq salt crab onion classic classic'],
  ],
  sweet: [
    [0.49, 'box', 'vanilla jubilee chocolate tea wafers'],
    [0.747, 'box', 'jubilee cocoa wafers chocolate jubilee'],
    [1.004, 'box', 'wafers vanilla tea oreoMilk chocolate'],
    [1.261, 'upright', 'jubilee tea vanilla wafers chocolate'],
    [1.53, 'box', 'tea oreo oreoMilk oreo jubilee'],
    [1.787, 'box', 'pie cocoa pie banana cocoa'],
  ],
  beer: [
    [0.49, 'can', 'bear baltic hunt krus engelman spaten heineken carlsberg'],
    [0.875, 'glass', 'kozel seven heineken tuborg bud kozel gus baltic'],
    [1.24, 'can', 'gus kozel heineken spaten engelman seven carlsberg bud'],
    [1.638, 'glass', 'kozel seven heineken cider gus gus'],
    [2.019, 'hook', 'garlic peanuts cheesePuff garlic toast'],
  ],
}

// Texture coordinates refer to the two product pictures supplied for the shop.
// The four flavours share one photograph. Project each onto its own profile,
// including the red cap, neck, shoulder, waist, label and five moulded feet.
export const bottles = [
  ['Дюшес', 155, 20, 957],
  ['Байкал', 431, 25, 951],
  ['Тархун', 702, 29, 951],
  ['Буратино', 974, 17, 945],
]
export const sodaIds = ['dushes', 'baikal', 'tarhun', 'chernoburatino']

export const snacks = [
  ['snack-0', 'Чипсы', '#b32232', '#146799'],
  ['korochki', 'Курица карри'],
  ['snack-2', 'Чеснок', '#216749', '#ae2128', 'garlic'],
  ['snack-3', 'Сыр', '#e9911b', '#164479', 'cheese'],
  ['snack-4', 'Сметана и лук', '#26769b', '#772e22', 'onion'],
]

// Base and seasoning colours on both the crisps and the printed bag.
export const seasonings = {
  classic: [0xf1c35f, 0xffe2a7], crab: [0xf0b85e, 0xc36530], onion: [0xf3d07f, 0x85843e],
  cheese: [0xf3b545, 0xd77520], salt: [0xeebe5b, 0xfff3c4], bbq: [0xde8c36, 0x8e4021], lime: [0xeccc68, 0x829442],
}
