export interface SeedPhrase {
  id: string
  topic: string
  nl: string
  en: string
  /** keyword-method hook: a sound-alike plus an image */
  mnemonic: string
}

// Hand-written starter deck (verified). AI-generated phrases will be added later and flagged "unverified".
export const SEED: SeedPhrase[] = [
  { id: 'g01', topic: 'Greetings', nl: 'Goedemorgen', en: 'Good morning', mnemonic: '"Goo-de-MOR-gen": a goody bag of MORE GIN waiting at sunrise.' },
  { id: 'g02', topic: 'Greetings', nl: 'Hoe gaat het met u?', en: 'How are you? (formal)', mnemonic: '"Hoo got it met oo": HOO GOT IT? Everybody you MET asks if you are okay.' },
  { id: 'g03', topic: 'Greetings', nl: 'Goed, dank u.', en: 'Fine, thank you.', mnemonic: '"Goot, dahnk oo": GOOD + DANK(e) — "good, thanks" sounds almost the same.' },
  { id: 'g04', topic: 'Greetings', nl: 'Ik heet Anna.', en: 'My name is Anna.', mnemonic: '"Ik hayt": HEET = HEATED. Picture your name branded in red-hot letters: you are "called" (heet) Anna.' },
  { id: 'g05', topic: 'Greetings', nl: 'Aangenaam kennis te maken.', en: 'Nice to meet you.', mnemonic: '"Aan-guh-nahm": ANGEL-NAME. An angel gives you its name; KENNIS = you get to KNOW it.' },
  { id: 'g06', topic: 'Greetings', nl: 'Tot ziens.', en: 'Goodbye.', mnemonic: '"Tot zeens": TOT = until, ZIENS = seeing, like "until (we) see (each other)".' },
  { id: 'g07', topic: 'Greetings', nl: 'Alstublieft.', en: 'Please / Here you are.', mnemonic: '"Al-stoo-bleeft": ALL-STOOL-LEFT. A waiter hands you the last stool: "here you are".' },
  { id: 'g08', topic: 'Greetings', nl: 'Dank u wel.', en: 'Thank you very much.', mnemonic: '"Dahnk oo vel": DANK + WELL: "thanks very well".' },
  { id: 'c01', topic: 'Communication', nl: 'Ik begrijp het niet.', en: "I don't understand.", mnemonic: '"Begrijp" = GRIP. I cannot GRIP it. NIET = NOT.' },
  { id: 'c02', topic: 'Communication', nl: 'Kunt u dat herhalen, alstublieft?', en: 'Can you repeat that, please?', mnemonic: '"Her-HAH-len": HER HAILS it again — a woman hails a taxi twice.' },
  { id: 'c03', topic: 'Communication', nl: 'Kunt u langzamer praten?', en: 'Can you speak more slowly?', mnemonic: '"Lang-zaam": LONG + SAME → LONGER, slower. PRATEN = PRATTLE.' },
  { id: 'c04', topic: 'Communication', nl: 'Spreekt u Engels?', en: 'Do you speak English?', mnemonic: '"Spreekt" ≈ SPEAK-t. ENGELS = ANGELS: do you speak with the angels?' },
  { id: 'c05', topic: 'Communication', nl: 'Ik leer Nederlands.', en: 'I am learning Dutch.', mnemonic: '"Leer" ≈ LEARN. NEDERLANDS = NETHER-LANDS, the low lands.' },
  { id: 'c06', topic: 'Communication', nl: 'Wat betekent dat?', en: 'What does that mean?', mnemonic: '"Be-TAY-kent": a BEAKED TENT — what does that strange tent mean?' },
  { id: 'c07', topic: 'Communication', nl: 'Kunt u mij helpen?', en: 'Can you help me?', mnemonic: '"Helpen" = HELP. KUNT = CAN (like "kunnen", a king can).' },
  { id: 'c08', topic: 'Communication', nl: 'Ik heb een vraag.', en: 'I have a question.', mnemonic: '"Vraag" sounds like "frahkh", a FROG croaking a question: "ribbit?" (German Frage, same root).' },
  { id: 'p01', topic: 'Personal', nl: 'Ik kom uit Spanje.', en: 'I come from Spain.', mnemonic: '"Kom uit" = COME OUT. I COME OUT of Spain.' },
  { id: 'p02', topic: 'Personal', nl: 'Ik woon in Utrecht.', en: 'I live in Utrecht.', mnemonic: '"Woon" ≈ WON. I WON a house in Utrecht — now I live there.' },
  { id: 'p03', topic: 'Personal', nl: 'Ik werk als kok.', en: 'I work as a cook.', mnemonic: '"Werk" = WORK. KOK ≈ COOK.' },
  { id: 'p04', topic: 'Personal', nl: 'Wat is uw adres?', en: 'What is your address?', mnemonic: 'UW = "oo-w" like "you" (formal). ADRES = ADDRESS.' },
  { id: 'p05', topic: 'Personal', nl: 'Wat is uw telefoonnummer?', en: 'What is your phone number?', mnemonic: 'TELEFOON-NUMMER = TELEPHONE NUMBER, almost the same.' },
  { id: 's01', topic: 'Shopping', nl: 'Hoeveel kost dit?', en: 'How much does this cost?', mnemonic: '"Hoo-vayl": HOW-VEIL: HOW MUCH is that VEIL? KOST = COST.' },
  { id: 's02', topic: 'Shopping', nl: 'Ik wil graag een kopje koffie.', en: "I'd like a cup of coffee.", mnemonic: 'KOPJE = little CUP. GRAAG = GRAB-it: I would gladly GRAB a coffee.' },
  { id: 's03', topic: 'Shopping', nl: 'Kan ik met de pin betalen?', en: 'Can I pay by card?', mnemonic: 'PIN = bank card PIN. BETALEN = BE-PAYING.' },
  { id: 's04', topic: 'Shopping', nl: 'Ik zoek de supermarkt.', en: "I'm looking for the supermarket.", mnemonic: '"Zoek" = SEEK. I SEEK the supermarket.' },
  { id: 'd01', topic: 'Directions', nl: 'Waar is het station?', en: 'Where is the station?', mnemonic: '"Vaar": WHERE = "vaar" like a FAR place: how FAR is the station?' },
  { id: 'd02', topic: 'Directions', nl: 'Ik ben de weg kwijt.', en: "I'm lost.", mnemonic: 'WEG = WAY, KWIJT = QUIT/lost. I QUIT the way — I lost the way.' },
  { id: 'm01', topic: 'Doctor', nl: 'Ik heb een afspraak.', en: 'I have an appointment.', mnemonic: '"AF-sprahk": OFF-SPEAK: we speak off the record at an appointment.' },
  { id: 'm02', topic: 'Doctor', nl: 'Ik voel me niet goed.', en: "I don't feel well.", mnemonic: '"Voel" = FEEL. NIET GOED = NOT GOOD.' },
  { id: 'm03', topic: 'Doctor', nl: 'Ik heb pijn in mijn rug.', en: 'I have pain in my back.', mnemonic: '"Pijn" = PINE (rhymes): a PINE needle in my back. RUG = RIDGE/back.' },
  { id: 'm04', topic: 'Doctor', nl: 'Ik wil een afspraak maken.', en: 'I want to make an appointment.', mnemonic: 'MAKEN = MAKE. Reuse "afspraak" from the doctor.' },
  { id: 't01', topic: 'Time', nl: 'Hoe laat is het?', en: 'What time is it?', mnemonic: '"LAAT" = LATE. HOW LATE is it? = what time.' },
  { id: 't02', topic: 'Time', nl: 'Het is half drie.', en: "It's half past two (2:30).", mnemonic: 'Dutch counts to the NEXT hour: HALF-THREE = half way to three = 2:30.' },
]
