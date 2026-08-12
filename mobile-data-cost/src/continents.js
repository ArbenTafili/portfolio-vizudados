// Mapeamento dos 155 países da base Cable.co.uk para os 5 continentes habitados.
// Convenção:
//   - Rússia, Cyprus → Europa (EU/política, embora geograficamente parte fique na Ásia).
//   - Turquia, Armênia, Geórgia, Azerbaijão → Ásia (Cáucaso/Anatólia, classificação ONU).
//   - Porto Rico → Américas (território dos EUA).
//   - Total: 5 continentes (Africa, Americas, Asia, Europe, Oceania).

export const CONTINENT_OF = {
    // ÁFRICA (46)
    'Algeria': 'África', 'Angola': 'África', 'Benin': 'África', 'Botswana': 'África',
    'Burkina Faso': 'África', 'Burundi': 'África', 'Cameroon': 'África',
    'Central African Republic': 'África', 'Chad': 'África', 'Congo': 'África',
    "Côte d'Ivoire": 'África', 'Egypt': 'África', 'Equatorial Guinea': 'África',
    'Eswatini': 'África', 'Ethiopia': 'África', 'Gabon': 'África', 'Gambia': 'África',
    'Ghana': 'África', 'Guinea': 'África', 'Guinea-Bissau': 'África', 'Kenya': 'África',
    'Lesotho': 'África', 'Liberia': 'África', 'Libya': 'África', 'Madagascar': 'África',
    'Malawi': 'África', 'Mali': 'África', 'Mauritania': 'África', 'Mauritius': 'África',
    'Morocco': 'África', 'Mozambique': 'África', 'Namibia': 'África', 'Niger': 'África',
    'Nigeria': 'África', 'Rwanda': 'África', 'Senegal': 'África', 'Sierra Leone': 'África',
    'Somalia': 'África', 'South Africa': 'África', 'Sudan': 'África', 'Tanzania': 'África',
    'Togo': 'África', 'Tunisia': 'África', 'Uganda': 'África', 'Western Sahara': 'África',
    'Zambia': 'África',

    // ÁSIA (45)
    'Afghanistan': 'Ásia', 'Armenia': 'Ásia', 'Azerbaijan': 'Ásia', 'Bahrain': 'Ásia',
    'Bangladesh': 'Ásia', 'Cambodia': 'Ásia', 'China': 'Ásia', 'Georgia': 'Ásia',
    'Hong Kong': 'Ásia', 'India': 'Ásia', 'Indonesia': 'Ásia', 'Iran': 'Ásia',
    'Iraq': 'Ásia', 'Israel': 'Ásia', 'Japan': 'Ásia', 'Jordan': 'Ásia',
    'Kazakhstan': 'Ásia', 'Kuwait': 'Ásia', 'Kyrgyzstan': 'Ásia', 'Lao PDR': 'Ásia',
    'Lebanon': 'Ásia', 'Malaysia': 'Ásia', 'Mongolia': 'Ásia', 'Myanmar': 'Ásia',
    'Nepal': 'Ásia', 'Oman': 'Ásia', 'Pakistan': 'Ásia', 'Palestine': 'Ásia',
    'Philippines': 'Ásia', 'Qatar': 'Ásia', 'Saudi Arabia': 'Ásia', 'Singapore': 'Ásia',
    'South Korea': 'Ásia', 'Sri Lanka': 'Ásia', 'Syria': 'Ásia', 'Taiwan': 'Ásia',
    'Tajikistan': 'Ásia', 'Thailand': 'Ásia', 'Timor-Leste': 'Ásia', 'Turkey': 'Ásia',
    'Turkmenistan': 'Ásia', 'United Arab Emirates': 'Ásia', 'Uzbekistan': 'Ásia',
    'Vietnam': 'Ásia', 'Yemen': 'Ásia',

    // EUROPA (37)
    'Albania': 'Europa', 'Austria': 'Europa', 'Belarus': 'Europa', 'Belgium': 'Europa',
    'Bosnia and Herzegovina': 'Europa', 'Bulgaria': 'Europa', 'Croatia': 'Europa',
    'Cyprus': 'Europa', 'Czech Republic': 'Europa', 'Denmark': 'Europa',
    'Estonia': 'Europa', 'Finland': 'Europa', 'France': 'Europa', 'Germany': 'Europa',
    'Greece': 'Europa', 'Hungary': 'Europa', 'Ireland': 'Europa', 'Italy': 'Europa',
    'Latvia': 'Europa', 'Lithuania': 'Europa', 'Macedonia': 'Europa', 'Moldova': 'Europa',
    'Monaco': 'Europa', 'Netherlands': 'Europa', 'Norway': 'Europa', 'Poland': 'Europa',
    'Portugal': 'Europa', 'Romania': 'Europa', 'Russian Federation': 'Europa',
    'Serbia': 'Europa', 'Slovakia': 'Europa', 'Slovenia': 'Europa', 'Spain': 'Europa',
    'Sweden': 'Europa', 'Switzerland': 'Europa', 'Ukraine': 'Europa',
    'United Kingdom': 'Europa',

    // AMÉRICAS (24)
    'Argentina': 'Américas', 'Bolivia': 'Américas', 'Brazil': 'Américas',
    'Canada': 'Américas', 'Chile': 'Américas', 'Colombia': 'Américas',
    'Costa Rica': 'Américas', 'Cuba': 'Américas', 'Dominican Republic': 'Américas',
    'Ecuador': 'Américas', 'El Salvador': 'Américas', 'Guatemala': 'Américas',
    'Haiti': 'Américas', 'Honduras': 'Américas', 'Jamaica': 'Américas',
    'Mexico': 'Américas', 'Nicaragua': 'Américas', 'Panama': 'Américas',
    'Paraguay': 'Américas', 'Peru': 'Américas', 'Puerto Rico': 'Américas',
    'Trinidad and Tobago': 'Américas', 'United States': 'Américas', 'Uruguay': 'Américas',

    // OCEANIA (3)
    'Australia': 'Oceania', 'New Zealand': 'Oceania', 'Papua New Guinea': 'Oceania',
};

// Ordem de exibição dos strips (de cima p/ baixo).
// Escolhi por tamanho do conjunto (mais países → mais informativo no topo),
// com Oceania no fim porque tem só 3.
export const CONTINENT_ORDER = ['África', 'Ásia', 'Europa', 'Américas', 'Oceania'];
