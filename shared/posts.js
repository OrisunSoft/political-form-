// The foundation's committee structure ("Swaraj Team" plan), used by both the server and the website.
// A member's `role` column stores a post code. Codes are saved in the database, so never rename one.
//
// `area` says what an admin has to fill in for a level:
//   region   - one of the six regions
//   district - a district
//   place    - a district plus a taluka, city, ward, village or booth name
// `shared: true` marks a post that several people hold at once.

const level = (code, mr, en, area, posts) => ({
  code,
  mr,
  en,
  ...area,
  posts: posts.map(([post, postMr, postEn, extra]) => ({
    code: code === 'general' ? post : `${code}.${post}`,
    mr: postMr,
    en: postEn,
    shared: code === 'general',
    ...extra,
  })),
});

export const LEVELS = [
  level('general', 'सामान्य सदस्य', 'General members', {}, [
    ['Member', 'सदस्य', 'Member'],
    ['Volunteer', 'स्वयंसेवक', 'Volunteer'],
    ['Booth worker', 'बूथ कार्यकर्ता', 'Booth worker'],
    ['Supporter', 'समर्थक', 'Supporter'],
  ]),
  level('state', 'राज्यस्तरीय कार्यकारिणी', 'State Executive Committee', {}, [
    ['founder_president', 'संस्थापक / केंद्रीय अध्यक्ष', 'Founder / Central President'],
    ['state_president', 'महाराष्ट्र प्रदेशाध्यक्ष', 'Maharashtra State President'],
    ['working_president', 'कार्याध्यक्ष', 'Working President'],
    ['vice_president_1', 'उपाध्यक्ष – १', 'Vice President – 1'],
    ['vice_president_2', 'उपाध्यक्ष – २', 'Vice President – 2'],
    ['vice_president_3', 'उपाध्यक्ष – ३', 'Vice President – 3'],
    ['vice_president_4', 'उपाध्यक्ष – ४', 'Vice President – 4'],
    ['vice_president_5', 'उपाध्यक्ष – ५', 'Vice President – 5'],
    ['vice_president_6', 'उपाध्यक्ष – ६', 'Vice President – 6'],
    ['general_secretary_1', 'सरचिटणीस – १', 'General Secretary – 1'],
    ['general_secretary_2', 'सरचिटणीस – २', 'General Secretary – 2'],
    ['organising_secretary', 'संघटन सचिव', 'Organising Secretary'],
    ['joint_organising_secretary', 'सहसंघटन सचिव', 'Joint Organising Secretary'],
    ['treasurer', 'कोषाध्यक्ष', 'Treasurer'],
    ['joint_treasurer', 'सहकोषाध्यक्ष', 'Joint Treasurer'],
  ]),
  level('region', 'विभागीय समिती', 'Regional Committee', { area: 'region' }, [
    ['president', 'विभागीय अध्यक्ष', 'Regional President'],
    ['working_president', 'विभागीय कार्याध्यक्ष', 'Regional Working President'],
    ['general_secretary', 'विभागीय सरचिटणीस', 'Regional General Secretary'],
    ['organising_secretary', 'विभागीय संघटन सचिव', 'Regional Organising Secretary'],
    ['women_coordinator', 'महिला विभाग समन्वयक', "Women's Wing Coordinator"],
    ['youth_coordinator', 'युवा विभाग समन्वयक', 'Youth Wing Coordinator'],
    ['media_head', 'प्रसिद्धी व माध्यम प्रमुख', 'Publicity and Media Head'],
  ]),
  level('district', 'जिल्हास्तरीय कार्यकारिणी', 'District Executive Committee', { area: 'district' }, [
    ['president', 'जिल्हाध्यक्ष', 'District President'],
    ['working_president', 'जिल्हा कार्याध्यक्ष', 'District Working President'],
    ['vice_president_1', 'उपाध्यक्ष – १', 'Vice President – 1'],
    ['vice_president_2', 'उपाध्यक्ष – २', 'Vice President – 2'],
    ['general_secretary', 'जिल्हा सरचिटणीस', 'District General Secretary'],
    ['organising_secretary', 'संघटन सचिव', 'Organising Secretary'],
    ['joint_secretary', 'सहसचिव', 'Joint Secretary'],
    ['treasurer', 'कोषाध्यक्ष', 'Treasurer'],
    ['women_head', 'महिला विभाग प्रमुख', "Women's Wing Head"],
    ['youth_head', 'युवा विभाग प्रमुख', 'Youth Wing Head'],
    ['media_head', 'प्रसिद्धी व माध्यम प्रमुख', 'Publicity and Media Head'],
    ['social_service_head', 'समाजसेवा विभाग प्रमुख', 'Social Service Head'],
    ['public_relations_coordinator', 'राजकीय व जनसंपर्क समन्वयक', 'Political and Public Relations Coordinator'],
  ]),
  level(
    'taluka',
    'तालुका व शहरस्तरीय कार्यकारिणी',
    'Taluka and City Executive Committee',
    { area: 'place', placeFrom: 'taluka', placeMr: 'तालुका किंवा शहर', placeEn: 'Taluka or city' },
    [
      ['president', 'तालुकाध्यक्ष / शहराध्यक्ष', 'Taluka President / City President'],
      ['working_president', 'कार्याध्यक्ष', 'Working President'],
      ['general_secretary', 'सरचिटणीस', 'General Secretary'],
      ['organising_secretary', 'संघटन सचिव', 'Organising Secretary'],
      ['treasurer', 'कोषाध्यक्ष', 'Treasurer'],
      ['women_coordinator', 'महिला विभाग समन्वयक', "Women's Wing Coordinator"],
      ['youth_coordinator', 'युवा विभाग समन्वयक', 'Youth Wing Coordinator'],
      ['social_service_coordinator', 'समाजसेवा समन्वयक', 'Social Service Coordinator'],
    ]
  ),
  level(
    'municipal',
    'महानगरपालिका, नगरपालिका व प्रभाग समिती',
    'Municipal and Ward Committee',
    { area: 'place', placeFrom: 'area', placeMr: 'शहर, झोन किंवा प्रभाग', placeEn: 'City, zone or ward' },
    [
      ['city_president', 'शहराध्यक्ष', 'City President'],
      ['zone_president', 'विभागीय / झोन अध्यक्ष', 'Divisional / Zone President'],
      ['ward_president', 'प्रभाग अध्यक्ष', 'Ward President'],
      ['ward_secretary', 'प्रभाग सचिव', 'Ward Secretary'],
      ['women_coordinator', 'महिला विभाग समन्वयक', "Women's Wing Coordinator"],
      ['youth_coordinator', 'युवा विभाग समन्वयक', 'Youth Wing Coordinator'],
      ['social_service_coordinator', 'समाजसेवा समन्वयक', 'Social Service Coordinator'],
      ['public_relations_head', 'स्थानिक जनसंपर्क प्रमुख', 'Local Public Relations Head'],
    ]
  ),
  level(
    'village',
    'गाव व ग्रामपंचायत समिती',
    'Village and Gram Panchayat Committee',
    { area: 'place', placeFrom: 'area', placeMr: 'गाव किंवा ग्रामपंचायत', placeEn: 'Village or gram panchayat' },
    [
      ['president', 'गाव अध्यक्ष', 'Village President'],
      ['secretary', 'गाव सचिव', 'Village Secretary'],
      ['social_service_coordinator', 'समाजसेवा समन्वयक', 'Social Service Coordinator'],
      ['women_coordinator', 'महिला समन्वयक', "Women's Coordinator"],
      ['youth_coordinator', 'युवा समन्वयक', 'Youth Coordinator'],
      ['registration_head', 'सदस्य नोंदणी प्रमुख', 'Member Registration Head'],
    ]
  ),
  level(
    'booth',
    'मतदान केंद्र व स्थानिक समिती',
    'Polling Booth and Local Committee',
    { area: 'place', placeFrom: 'area', placeMr: 'मतदान केंद्र किंवा ठिकाण', placeEn: 'Polling booth or locality' },
    [
      ['coordinator', 'मतदान केंद्र समन्वयक', 'Polling Booth Coordinator'],
      ['joint_coordinator', 'सहसमन्वयक', 'Joint Coordinator'],
      ['active_member', 'सक्रिय सदस्य', 'Active Member', { shared: true }],
      ['volunteer_head', 'स्वयंसेवक प्रमुख', 'Volunteer Head'],
    ]
  ),
  level('wing', 'राज्यस्तरीय विभाग व विशेष आघाड्या', 'State Departments and Special Wings', {}, [
    ['organisation', 'संघटन विभाग – प्रदेश संघटन प्रमुख', 'Organisation – State Organisation Head'],
    ['political_policy', 'राजकीय विषय व धोरण विभाग – प्रदेश प्रमुख', 'Political Affairs and Policy – State Head'],
    ['social_service', 'समाजसेवा विभाग – प्रदेश प्रमुख', 'Social Service – State Head'],
    ['youth', 'युवा विभाग – प्रदेशाध्यक्ष', 'Youth Wing – State President'],
    ['women', 'महिला विभाग – प्रदेशाध्यक्ष', "Women's Wing – State President"],
    ['students', 'विद्यार्थी विभाग – प्रदेशाध्यक्ष', 'Students Wing – State President'],
    ['farmers', 'शेतकरी विभाग – प्रदेशाध्यक्ष', 'Farmers Wing – State President'],
    ['labour', 'कामगार व रोजगार विभाग – प्रदेश प्रमुख', 'Labour and Employment – State Head'],
    ['education', 'शिक्षण विभाग – प्रदेश प्रमुख', 'Education – State Head'],
    ['health', 'आरोग्य विभाग – प्रदेश प्रमुख', 'Health – State Head'],
    ['legal', 'विधी व कायदेविषयक विभाग – प्रदेश प्रमुख', 'Legal Affairs – State Head'],
    ['media', 'प्रसिद्धी व माध्यम विभाग – प्रदेश प्रमुख', 'Publicity and Media – State Head'],
    ['digital', 'डिजिटल व माहिती-तंत्रज्ञान विभाग – प्रदेश प्रमुख', 'Digital and IT – State Head'],
    ['environment', 'पर्यावरण विभाग – प्रदेश प्रमुख', 'Environment – State Head'],
    ['trade', 'व्यापार व उद्योग विभाग – प्रदेश प्रमुख', 'Trade and Industry – State Head'],
    ['finance', 'आर्थिक व लेखा विभाग – प्रदेश कोषाध्यक्ष', 'Finance and Accounts – State Treasurer'],
    ['research', 'संशोधन व धोरण विभाग – प्रदेश समन्वयक', 'Research and Policy – State Coordinator'],
    ['training', 'प्रशिक्षण व क्षमता विकास विभाग – प्रदेश प्रमुख', 'Training and Capacity Building – State Head'],
  ]),
];

export const REGIONS = {
  konkan: { mr: 'कोकण विभाग', en: 'Konkan Region' },
  pune: { mr: 'पुणे विभाग', en: 'Pune Region' },
  nashik: { mr: 'नाशिक विभाग', en: 'Nashik Region' },
  sambhajinagar: { mr: 'छत्रपती संभाजीनगर विभाग', en: 'Chhatrapati Sambhajinagar Region' },
  amravati: { mr: 'अमरावती विभाग', en: 'Amravati Region' },
  nagpur: { mr: 'नागपूर विभाग', en: 'Nagpur Region' },
};

// Keys match client/src/data/maharashtraLocations.js. Pimpri-Chinchwad is a separate unit in the plan.
// The plan's list is cut off for two regions: Jalgaon and Nandurbar are placed in Nashik,
// Parbhani and Hingoli in Chhatrapati Sambhajinagar.
export const DISTRICTS = {
  'Ahmednagar (Ahilyanagar)': { mr: 'अहिल्यानगर', region: 'nashik' },
  Akola: { mr: 'अकोला', region: 'amravati' },
  Amravati: { mr: 'अमरावती', region: 'amravati' },
  'Aurangabad (Chhatrapati Sambhajinagar)': { mr: 'छत्रपती संभाजीनगर', region: 'sambhajinagar' },
  Beed: { mr: 'बीड', region: 'sambhajinagar' },
  Bhandara: { mr: 'भंडारा', region: 'nagpur' },
  Buldhana: { mr: 'बुलढाणा', region: 'amravati' },
  Chandrapur: { mr: 'चंद्रपूर', region: 'nagpur' },
  Dhule: { mr: 'धुळे', region: 'nashik' },
  Gadchiroli: { mr: 'गडचिरोली', region: 'nagpur' },
  Gondia: { mr: 'गोंदिया', region: 'nagpur' },
  Hingoli: { mr: 'हिंगोली', region: 'sambhajinagar' },
  Jalgaon: { mr: 'जळगाव', region: 'nashik' },
  Jalna: { mr: 'जालना', region: 'sambhajinagar' },
  Kolhapur: { mr: 'कोल्हापूर', region: 'pune' },
  Latur: { mr: 'लातूर', region: 'sambhajinagar' },
  'Mumbai City': { mr: 'मुंबई शहर', region: 'konkan' },
  'Mumbai Suburban': { mr: 'मुंबई उपनगर', region: 'konkan' },
  Nagpur: { mr: 'नागपूर', region: 'nagpur' },
  Nanded: { mr: 'नांदेड', region: 'sambhajinagar' },
  Nandurbar: { mr: 'नंदुरबार', region: 'nashik' },
  Nashik: { mr: 'नाशिक', region: 'nashik' },
  'Osmanabad (Dharashiv)': { mr: 'धाराशिव', region: 'sambhajinagar' },
  Palghar: { mr: 'पालघर', region: 'konkan' },
  Parbhani: { mr: 'परभणी', region: 'sambhajinagar' },
  'Pimpri-Chinchwad': { mr: 'पिंपरी-चिंचवड', region: 'pune' },
  Pune: { mr: 'पुणे', region: 'pune' },
  Raigad: { mr: 'रायगड', region: 'konkan' },
  Ratnagiri: { mr: 'रत्नागिरी', region: 'konkan' },
  Sangli: { mr: 'सांगली', region: 'pune' },
  Satara: { mr: 'सातारा', region: 'pune' },
  Sindhudurg: { mr: 'सिंधुदुर्ग', region: 'konkan' },
  Solapur: { mr: 'सोलापूर', region: 'pune' },
  Thane: { mr: 'ठाणे', region: 'konkan' },
  Wardha: { mr: 'वर्धा', region: 'nagpur' },
  Washim: { mr: 'वाशिम', region: 'amravati' },
  Yavatmal: { mr: 'यवतमाळ', region: 'amravati' },
};

const POSTS = new Map(LEVELS.flatMap((l) => l.posts.map((post) => [post.code, { ...post, level: l }])));

export const findPost = (code) => POSTS.get(code) || null;
export const findLevel = (code) => LEVELS.find((l) => l.code === code) || null;
export const districtName = (key, lang) => (lang === 'mr' && DISTRICTS[key]?.mr) || key;

// Words for a member's saved post: { title, area, level, general }, or null when none is assigned
export function describePost(member, lang) {
  if (!member?.role) return null;
  const post = findPost(member.role);
  if (!post) return { title: member.role, area: '', level: '', general: true };

  const district = member.role_district ? districtName(member.role_district, lang) : '';
  const place =
    post.level.area === 'region' ? REGIONS[member.role_area]?.[lang] || member.role_area : member.role_area;
  return {
    title: post[lang],
    area: [place, district].filter(Boolean).join(', '),
    level: post.level[lang],
    general: post.level.code === 'general',
  };
}
