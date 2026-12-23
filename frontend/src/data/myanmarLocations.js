export const OTHER_LOCATION = "__OTHER__";

export const MYANMAR_LOCATIONS = {
  Yangon: [
    "Ahlone",
    "Bahan",
    "Botataung",
    "Dagon",
    "Dawbon",
    "Hlaing",
    "Hlaingthaya",
    "Insein",
    "Kamayut",
    "Kyauktada",
    "Kyimyindaing",
    "Lanmadaw",
    "Latha",
    "Mayangon",
    "Mingaladon",
    "Mingalar Taungnyunt",
    "North Okkalapa",
    "Pazundaung",
    "Sanchaung",
    "Shwepyitha",
    "South Okkalapa",
    "Tamwe",
    "Thaketa",
    "Thingangyun",
    "Yankin",
  ],
  Mandalay: [
    "Aungmyethazan",
    "Chanayethazan",
    "Chanmyathazi",
    "Maha Aungmyay",
    "Patheingyi",
    "Pyigyidagun",
    "Amarapura",
  ],
  "Nay Pyi Taw": [
    "Dekkhinathiri",
    "Lewe",
    "Ottarathiri",
    "Pobbathiri",
    "Pyinmana",
    "Tatkon",
    "Zabuthiri",
  ],
  Mawlamyine: [
    "Mawlamyine",
    "Chaungzon",
    "Kyaikmaraw",
    "Mudon",
    "Thanbyuzayat",
  ],
  Bago: ["Bago", "Daik-U", "Kawa", "Nyaunglebin", "Thanatpin", "Waw"],
  Taunggyi: [
    "Taunggyi",
    "Ayetharyar",
    "Kalaw",
    "Nyaungshwe",
    "Pindaya",
  ],
  Pathein: [
    "Pathein",
    "Kangyidaunt",
    "Kyaunggon",
    "Ngapudaw",
    "Thabaung",
    "Yegyi",
  ],
  Monywa: ["Monywa", "Ayadaw", "Budalin", "Chaung-U", "Yinmabin"],
  Magway: ["Magway", "Chauk", "Minbu", "Pwintbyu", "Salin", "Yenangyaung"],
  Meiktila: ["Meiktila", "Mahlaing", "Pyawbwe", "Thazi", "Wundwin"],
  Myitkyina: [
    "Myitkyina",
    "Chipwi",
    "Injangyang",
    "Tanai",
    "Waingmaw",
  ],
};

export const MYANMAR_CITIES = Object.keys(MYANMAR_LOCATIONS);

export function getTownships(city) {
  return MYANMAR_LOCATIONS[city] || [];
}
