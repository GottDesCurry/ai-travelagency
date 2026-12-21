import type { Locale } from './i18n'

// Texts for the help page (/hilfe) and the contact page (/kontakt). German is the source; every
// interface language must translate every key (checked by TypeScript through Record<Locale, …>).
// The German FAQ also feeds the FAQPage structured data and /llms.txt (see help-faq.ts).

export type FaqEntry = readonly [question: string, answer: string]

export interface HelpMessages {
  title: string
  quickTitle: string
  quick: readonly string[]
  faq: readonly FaqEntry[]
  toContact: string
  moreQuestions: string
  contactTitle: string
  contactIntro: string
  contactButton: string
  contactNote: string
  contactBooked: string
  contactPrivacy: string
  feedbackTitle: string
  feedbackIntro: string
  feedbackTemplate: string
  toHelp: string
}

const de: HelpMessages = {
  title: 'Hilfe',
  quickTitle: 'So findest du deine Reise',
  quick: [
    'Gib Ziel und zukünftige Reisedaten ein und starte die Suche.',
    'Sortiere Flüge nach Preis oder Dauer und nutze die Filter, zum Beispiel für Direktflüge.',
    'Lege Flug und Hotel in «Meine Reise». Dort siehst du den Gesamtpreis und was noch zu buchen ist.',
    'Öffne das Angebot beim Anbieter und prüfe Daten, Gesamtpreis und Bedingungen, bevor du buchst.',
    'Etwas unklar oder kaputt? Schreib uns über die Kontaktseite.',
  ],
  faq: [
    ['Wie suche ich eine Reise?', 'Gib Abflugort und Reiseziel als Stadt oder Flughafencode ein, wähle die Reisedaten und 1–9 Erwachsene. Du kannst Flüge und Hotels zusammen oder getrennt suchen. Für Hotels braucht es ein Check-out-Datum nach dem Check-in.'],
    ['Woher kommen die Angebote?', 'Wir fragen mehrere Quellen gleichzeitig ab, zum Beispiel Booking.com, Google Flights und Google Hotels sowie zwischengespeicherte Preise von Aviasales. Aktivitäten kommen von Viator. Wir zeigen nur Angebote, die ein Anbieter tatsächlich geliefert hat.'],
    ['Brauche ich die KI?', 'Nein. Du kannst die Felder direkt ausfüllen. Der Reisewunsch, der KI-Reiseberater und der KI-Tagesplan sind Hilfen; prüfe die übernommenen Angaben.'],
    ['Kann ich hier buchen und bezahlen?', 'Nein. Wir zeigen und vergleichen Angebote und leiten dich zum Anbieter weiter. Buchung, Zahlung und Bestätigung erfolgen dort. Ein Klick auf ein Angebot ist noch keine Reservierung. In «Meine Reise» siehst du, welche Teile du noch buchen musst.'],
    ['Welche Kosten sind enthalten?', 'Die Beträge stammen vom Anbieter. Prüfe vor der Buchung dessen Gesamtpreis für alle Reisenden, Gepäck, Zimmerbelegung, Gebühren und Stornobedingungen. Wir garantieren keine vollständige Marktübersicht und keinen Bestpreis.'],
    ['Warum sehe ich keine Angebote oder einen Fehler?', 'Ein Anbieter kann vorübergehend nicht erreichbar sein, sein Tageslimit erreicht haben oder für die Strecke nichts liefern. Flug- und Hotelsuche laufen unabhängig voneinander. Versuche es später noch einmal oder ändere Datum oder Flughafen.'],
    ['Wo werden meine Merkliste und «Meine Reise» gespeichert?', 'Nur in diesem Browser. Es gibt kein Konto und keine Synchronisierung. Auf geteilten Geräten solltest du die Einträge löschen. Private Browsermodi oder gelöschte Browserdaten entfernen sie.'],
    ['Verdient ihr an meiner Buchung?', 'Bei manchen Anbietern ja: Buchst du über einen Partnerlink, erhalten wir eventuell eine Provision. Dein Preis ändert sich dadurch nicht, und die Reihenfolge der Ergebnisse hängt nicht davon ab.'],
    ['Was ist mit Ferienwohnungen, Kindern und Direktzahlung?', 'Diese Funktionen gibt es noch nicht. Die Suche ist derzeit für Erwachsene ausgelegt.'],
    ['Wer hilft nach einer Buchung?', 'Der Anbieter, bei dem du gebucht hast. Seine Kontaktdaten stehen in der Buchungsbestätigung. Feedback zu dieser Website kannst du über unsere Kontaktseite senden.'],
  ],
  moreQuestions: 'Weitere Fragen ({n})',
  toContact: 'Kontakt und Fehler melden',
  contactTitle: 'Kontakt',
  contactIntro: 'Fragen, Feedback oder Partneranfragen kannst du per E-Mail an uns richten.',
  contactButton: 'E-Mail-Programm öffnen',
  contactNote: 'Die Nachricht wird in deinem E-Mail-Programm erstellt und erst durch dich versendet.',
  contactBooked: 'Für eine bereits gebuchte Reise wende dich bitte an den Anbieter, bei dem du gebucht hast. Seine Kontaktdaten stehen in deiner Buchungsbestätigung. {brand} erstellt keine Buchungen und nimmt keine Zahlungen entgegen.',
  contactPrivacy: 'Bitte sende keine Ausweiskopien, Karteninformationen oder Passwörter. Für einen Fehlerbericht helfen Datum, gewählte Suchoptionen und die angezeigte Fehlermeldung.',
  feedbackTitle: 'Feedback',
  feedbackIntro: 'Kopiere diese Vorlage in deine E-Mail. Ein Screenshot kann helfen; persönliche Daten bitte vorher entfernen.',
  feedbackTemplate: 'Gerät und Browser:\nDatum und Uhrzeit:\nWas wollte ich machen?\nWelche Schritte habe ich ausgeführt?\nWas habe ich erwartet?\nWas ist tatsächlich passiert?\nAngezeigte Fehlermeldung:\nWas würde die Planung einfacher machen?',
  toHelp: 'Hilfe zur Suche',
}

const en: HelpMessages = {
  title: 'Help',
  quickTitle: 'How to find your trip',
  quick: [
    'Enter your destination and future travel dates, then start the search.',
    'Sort flights by price or duration and use the filters, for example for direct flights.',
    'Add flight and hotel to «My trip». There you see the total price and what is still left to book.',
    'Open the offer at the provider and check dates, total price and conditions before you book.',
    'Something unclear or broken? Write to us via the contact page.',
  ],
  faq: [
    ['How do I search for a trip?', 'Enter departure and destination as a city or airport code, choose your dates and 1–9 adults. You can search flights and hotels together or separately. Hotels need a check-out date after the check-in date.'],
    ['Where do the offers come from?', 'We query several sources at the same time, for example Booking.com, Google Flights and Google Hotels, plus cached prices from Aviasales. Activities come from Viator. We only show offers that a provider actually delivered.'],
    ['Do I need the AI?', 'No. You can fill in the fields directly. The travel wish, the AI travel advisor and the AI day plan are aids; check the details they fill in.'],
    ['Can I book and pay here?', 'No. We show and compare offers and send you to the provider. Booking, payment and confirmation happen there. Clicking an offer is not a reservation. «My trip» shows which parts you still need to book.'],
    ['Which costs are included?', 'The amounts come from the provider. Before booking, check their total price for all travellers, luggage, room occupancy, fees and cancellation terms. We do not guarantee a complete market overview or the best price.'],
    ['Why do I see no offers or an error?', 'A provider may be temporarily unavailable, may have reached its daily limit or may have nothing for the route. Flight and hotel search run independently. Try again later or change the date or airport.'],
    ['Where are my saved items and «My trip» stored?', 'Only in this browser. There is no account and no syncing. Delete the entries on shared devices. Private browsing or clearing browser data removes them.'],
    ['Do you earn money from my booking?', 'With some providers, yes: if you book through a partner link, we may receive a commission. Your price does not change, and the order of the results does not depend on it.'],
    ['What about holiday rentals, children and direct payment?', 'These features are not available yet. The search is currently designed for adults.'],
    ['Who helps after a booking?', 'The provider you booked with. Their contact details are in your booking confirmation. You can send feedback about this website through our contact page.'],
  ],
  moreQuestions: 'More questions ({n})',
  toContact: 'Contact and report a problem',
  contactTitle: 'Contact',
  contactIntro: 'You can send us questions, feedback or partnership requests by email.',
  contactButton: 'Open email app',
  contactNote: 'The message is created in your email app and only sent by you.',
  contactBooked: 'For a trip you have already booked, please contact the provider you booked with. Their contact details are in your booking confirmation. {brand} does not create bookings and does not take payments.',
  contactPrivacy: 'Please do not send ID copies, card details or passwords. For a bug report, the date, the search options you chose and the error message shown are helpful.',
  feedbackTitle: 'Feedback',
  feedbackIntro: 'Copy this template into your email. A screenshot can help; please remove personal data first.',
  feedbackTemplate: 'Device and browser:\nDate and time:\nWhat did I want to do?\nWhich steps did I take?\nWhat did I expect?\nWhat actually happened?\nError message shown:\nWhat would make planning easier?',
  toHelp: 'Help with searching',
}

const nl: HelpMessages = {
  title: 'Hulp',
  quickTitle: 'Zo vind je je reis',
  quick: [
    'Vul je bestemming en toekomstige reisdata in en start het zoeken.',
    'Sorteer vluchten op prijs of duur en gebruik de filters, bijvoorbeeld voor directe vluchten.',
    'Zet vlucht en hotel in «Mijn reis». Daar zie je de totaalprijs en wat je nog moet boeken.',
    'Open het aanbod bij de aanbieder en controleer data, totaalprijs en voorwaarden voordat je boekt.',
    'Iets onduidelijk of kapot? Schrijf ons via de contactpagina.',
  ],
  faq: [
    ['Hoe zoek ik een reis?', 'Vul vertrekplaats en bestemming in als stad of luchthavencode, kies je reisdata en 1–9 volwassenen. Je kunt vluchten en hotels samen of apart zoeken. Voor hotels is een uitcheckdatum na de incheckdatum nodig.'],
    ['Waar komen de aanbiedingen vandaan?', 'We vragen meerdere bronnen tegelijk op, bijvoorbeeld Booking.com, Google Flights en Google Hotels, plus tijdelijk opgeslagen prijzen van Aviasales. Activiteiten komen van Viator. We tonen alleen aanbiedingen die een aanbieder echt heeft geleverd.'],
    ['Heb ik de AI nodig?', 'Nee. Je kunt de velden zelf invullen. De reiswens, de AI-reisadviseur en het AI-dagplan zijn hulpmiddelen; controleer de overgenomen gegevens.'],
    ['Kan ik hier boeken en betalen?', 'Nee. We tonen en vergelijken aanbiedingen en sturen je door naar de aanbieder. Boeking, betaling en bevestiging gebeuren daar. Een klik op een aanbod is nog geen reservering. In «Mijn reis» zie je welke delen je nog moet boeken.'],
    ['Welke kosten zijn inbegrepen?', 'De bedragen komen van de aanbieder. Controleer voor het boeken diens totaalprijs voor alle reizigers, bagage, kamerbezetting, kosten en annuleringsvoorwaarden. We garanderen geen volledig marktoverzicht en geen laagste prijs.'],
    ['Waarom zie ik geen aanbiedingen of een foutmelding?', 'Een aanbieder kan tijdelijk onbereikbaar zijn, zijn daglimiet hebben bereikt of niets voor de route hebben. Vlucht- en hotelzoeken werken los van elkaar. Probeer het later opnieuw of wijzig datum of luchthaven.'],
    ['Waar worden mijn verlanglijst en «Mijn reis» opgeslagen?', 'Alleen in deze browser. Er is geen account en geen synchronisatie. Verwijder de items op gedeelde apparaten. Privé browsen of gewiste browsergegevens verwijderen ze.'],
    ['Verdienen jullie aan mijn boeking?', 'Bij sommige aanbieders wel: boek je via een partnerlink, dan ontvangen we mogelijk een commissie. Je prijs verandert daardoor niet en de volgorde van de resultaten hangt er niet van af.'],
    ['En vakantiewoningen, kinderen en directe betaling?', 'Die functies zijn er nog niet. Het zoeken is momenteel bedoeld voor volwassenen.'],
    ['Wie helpt na een boeking?', 'De aanbieder bij wie je hebt geboekt. Zijn contactgegevens staan in je boekingsbevestiging. Feedback over deze website kun je via onze contactpagina sturen.'],
  ],
  moreQuestions: 'Meer vragen ({n})',
  toContact: 'Contact en probleem melden',
  contactTitle: 'Contact',
  contactIntro: 'Vragen, feedback of partnerverzoeken kun je per e-mail naar ons sturen.',
  contactButton: 'E-mailprogramma openen',
  contactNote: 'Het bericht wordt in je e-mailprogramma gemaakt en pas door jou verstuurd.',
  contactBooked: 'Voor een reis die je al hebt geboekt, neem je contact op met de aanbieder bij wie je hebt geboekt. Zijn contactgegevens staan in je boekingsbevestiging. {brand} maakt geen boekingen en neemt geen betalingen aan.',
  contactPrivacy: 'Stuur geen kopieën van identiteitsbewijzen, kaartgegevens of wachtwoorden. Voor een foutmelding helpen de datum, de gekozen zoekopties en de getoonde foutmelding.',
  feedbackTitle: 'Feedback',
  feedbackIntro: 'Kopieer dit sjabloon in je e-mail. Een screenshot kan helpen; verwijder eerst persoonlijke gegevens.',
  feedbackTemplate: 'Apparaat en browser:\nDatum en tijd:\nWat wilde ik doen?\nWelke stappen heb ik gezet?\nWat verwachtte ik?\nWat gebeurde er echt?\nGetoonde foutmelding:\nWat zou het plannen makkelijker maken?',
  toHelp: 'Hulp bij het zoeken',
}

const fr: HelpMessages = {
  title: 'Aide',
  quickTitle: 'Comment trouver ton voyage',
  quick: [
    'Saisis ta destination et des dates futures, puis lance la recherche.',
    'Trie les vols par prix ou par durée et utilise les filtres, par exemple pour les vols directs.',
    'Ajoute le vol et l’hôtel à «Mon voyage». Tu y vois le prix total et ce qu’il reste à réserver.',
    'Ouvre l’offre chez le prestataire et vérifie les dates, le prix total et les conditions avant de réserver.',
    'Quelque chose n’est pas clair ou ne fonctionne pas ? Écris-nous via la page de contact.',
  ],
  faq: [
    ['Comment rechercher un voyage ?', 'Saisis le départ et la destination sous forme de ville ou de code d’aéroport, choisis les dates et 1 à 9 adultes. Tu peux rechercher vols et hôtels ensemble ou séparément. Pour les hôtels, il faut une date de départ après la date d’arrivée.'],
    ['D’où viennent les offres ?', 'Nous interrogeons plusieurs sources en même temps, par exemple Booking.com, Google Flights et Google Hotels, ainsi que des prix en cache d’Aviasales. Les activités viennent de Viator. Nous n’affichons que des offres réellement fournies par un prestataire.'],
    ['Ai-je besoin de l’IA ?', 'Non. Tu peux remplir les champs toi-même. Le souhait de voyage, le conseiller IA et le programme IA sont des aides ; vérifie les informations reprises.'],
    ['Puis-je réserver et payer ici ?', 'Non. Nous affichons et comparons les offres et te redirigeons vers le prestataire. La réservation, le paiement et la confirmation se font chez lui. Un clic sur une offre n’est pas une réservation. «Mon voyage» indique ce qu’il te reste à réserver.'],
    ['Quels frais sont inclus ?', 'Les montants viennent du prestataire. Avant de réserver, vérifie son prix total pour tous les voyageurs, les bagages, l’occupation des chambres, les frais et les conditions d’annulation. Nous ne garantissons ni une vue complète du marché ni le meilleur prix.'],
    ['Pourquoi ne vois-je aucune offre ou une erreur ?', 'Un prestataire peut être temporairement indisponible, avoir atteint sa limite journalière ou n’avoir rien pour ce trajet. Les recherches de vols et d’hôtels sont indépendantes. Réessaie plus tard ou change la date ou l’aéroport.'],
    ['Où sont enregistrés mes favoris et «Mon voyage» ?', 'Uniquement dans ce navigateur. Il n’y a ni compte ni synchronisation. Sur un appareil partagé, supprime les entrées. La navigation privée ou l’effacement des données du navigateur les supprime.'],
    ['Gagnez-vous de l’argent sur ma réservation ?', 'Avec certains prestataires, oui : si tu réserves via un lien partenaire, nous pouvons recevoir une commission. Ton prix ne change pas et l’ordre des résultats n’en dépend pas.'],
    ['Et les locations de vacances, les enfants et le paiement direct ?', 'Ces fonctions n’existent pas encore. La recherche est actuellement conçue pour les adultes.'],
    ['Qui m’aide après une réservation ?', 'Le prestataire chez qui tu as réservé. Ses coordonnées figurent dans ta confirmation de réservation. Tu peux envoyer tes remarques sur ce site via notre page de contact.'],
  ],
  moreQuestions: 'Autres questions ({n})',
  toContact: 'Contact et signaler un problème',
  contactTitle: 'Contact',
  contactIntro: 'Tu peux nous envoyer tes questions, remarques ou demandes de partenariat par e-mail.',
  contactButton: 'Ouvrir la messagerie',
  contactNote: 'Le message est créé dans ta messagerie et c’est toi qui l’envoies.',
  contactBooked: 'Pour un voyage déjà réservé, adresse-toi au prestataire chez qui tu as réservé. Ses coordonnées figurent dans ta confirmation de réservation. {brand} ne crée pas de réservations et n’encaisse aucun paiement.',
  contactPrivacy: 'N’envoie pas de copies de pièces d’identité, de données de carte ni de mots de passe. Pour signaler une erreur, la date, les options de recherche choisies et le message d’erreur affiché sont utiles.',
  feedbackTitle: 'Remarques',
  feedbackIntro: 'Copie ce modèle dans ton e-mail. Une capture d’écran peut aider ; retire d’abord les données personnelles.',
  feedbackTemplate: 'Appareil et navigateur :\nDate et heure :\nQu’est-ce que je voulais faire ?\nQuelles étapes ai-je suivies ?\nQu’est-ce que j’attendais ?\nQue s’est-il réellement passé ?\nMessage d’erreur affiché :\nQu’est-ce qui faciliterait la planification ?',
  toHelp: 'Aide à la recherche',
}

const it: HelpMessages = {
  title: 'Aiuto',
  quickTitle: 'Come trovare il tuo viaggio',
  quick: [
    'Inserisci la meta e date di viaggio future, poi avvia la ricerca.',
    'Ordina i voli per prezzo o durata e usa i filtri, per esempio per i voli diretti.',
    'Aggiungi volo e hotel a «Il mio viaggio». Lì vedi il prezzo totale e cosa resta da prenotare.',
    'Apri l’offerta presso il fornitore e controlla date, prezzo totale e condizioni prima di prenotare.',
    'Qualcosa non è chiaro o non funziona? Scrivici dalla pagina contatti.',
  ],
  faq: [
    ['Come cerco un viaggio?', 'Inserisci partenza e meta come città o codice aeroportuale, scegli le date e da 1 a 9 adulti. Puoi cercare voli e hotel insieme o separatamente. Per gli hotel serve una data di check-out successiva al check-in.'],
    ['Da dove vengono le offerte?', 'Interroghiamo più fonti contemporaneamente, per esempio Booking.com, Google Flights e Google Hotels, oltre ai prezzi memorizzati di Aviasales. Le attività vengono da Viator. Mostriamo solo offerte effettivamente fornite da un fornitore.'],
    ['Mi serve l’IA?', 'No. Puoi compilare i campi direttamente. Il desiderio di viaggio, il consulente IA e il programma IA sono aiuti; controlla i dati inseriti.'],
    ['Posso prenotare e pagare qui?', 'No. Mostriamo e confrontiamo le offerte e ti inoltriamo al fornitore. Prenotazione, pagamento e conferma avvengono lì. Un clic su un’offerta non è una prenotazione. In «Il mio viaggio» vedi quali parti devi ancora prenotare.'],
    ['Quali costi sono inclusi?', 'Gli importi provengono dal fornitore. Prima di prenotare controlla il suo prezzo totale per tutti i viaggiatori, bagagli, occupazione delle camere, commissioni e condizioni di cancellazione. Non garantiamo una panoramica completa del mercato né il prezzo migliore.'],
    ['Perché non vedo offerte o vedo un errore?', 'Un fornitore può essere temporaneamente non raggiungibile, aver raggiunto il limite giornaliero o non avere nulla per la tratta. La ricerca di voli e quella di hotel sono indipendenti. Riprova più tardi o cambia data o aeroporto.'],
    ['Dove vengono salvati i preferiti e «Il mio viaggio»?', 'Solo in questo browser. Non ci sono account né sincronizzazione. Sui dispositivi condivisi elimina le voci. La navigazione privata o la cancellazione dei dati del browser le rimuove.'],
    ['Guadagnate sulla mia prenotazione?', 'Con alcuni fornitori sì: se prenoti tramite un link partner, potremmo ricevere una commissione. Il tuo prezzo non cambia e l’ordine dei risultati non ne dipende.'],
    ['E case vacanza, bambini e pagamento diretto?', 'Queste funzioni non esistono ancora. La ricerca è pensata al momento per adulti.'],
    ['Chi mi aiuta dopo una prenotazione?', 'Il fornitore presso cui hai prenotato. I suoi contatti sono nella conferma di prenotazione. Puoi inviarci un feedback su questo sito dalla nostra pagina contatti.'],
  ],
  moreQuestions: 'Altre domande ({n})',
  toContact: 'Contatti e segnala un problema',
  contactTitle: 'Contatti',
  contactIntro: 'Puoi inviarci domande, feedback o richieste di partnership via e-mail.',
  contactButton: 'Apri il programma e-mail',
  contactNote: 'Il messaggio viene creato nel tuo programma e-mail e inviato solo da te.',
  contactBooked: 'Per un viaggio già prenotato rivolgiti al fornitore presso cui hai prenotato. I suoi contatti sono nella conferma di prenotazione. {brand} non crea prenotazioni e non riceve pagamenti.',
  contactPrivacy: 'Non inviare copie di documenti d’identità, dati di carte o password. Per segnalare un errore sono utili la data, le opzioni di ricerca scelte e il messaggio di errore mostrato.',
  feedbackTitle: 'Feedback',
  feedbackIntro: 'Copia questo modello nella tua e-mail. Uno screenshot può aiutare; rimuovi prima i dati personali.',
  feedbackTemplate: 'Dispositivo e browser:\nData e ora:\nCosa volevo fare?\nQuali passaggi ho eseguito?\nCosa mi aspettavo?\nCosa è successo davvero?\nMessaggio di errore mostrato:\nCosa renderebbe la pianificazione più facile?',
  toHelp: 'Aiuto per la ricerca',
}

const es: HelpMessages = {
  title: 'Ayuda',
  quickTitle: 'Cómo encontrar tu viaje',
  quick: [
    'Introduce el destino y fechas de viaje futuras e inicia la búsqueda.',
    'Ordena los vuelos por precio o duración y usa los filtros, por ejemplo para vuelos directos.',
    'Añade vuelo y hotel a «Mi viaje». Allí ves el precio total y lo que aún falta reservar.',
    'Abre la oferta en el proveedor y comprueba fechas, precio total y condiciones antes de reservar.',
    '¿Algo no está claro o no funciona? Escríbenos desde la página de contacto.',
  ],
  faq: [
    ['¿Cómo busco un viaje?', 'Introduce el origen y el destino como ciudad o código de aeropuerto, elige las fechas y de 1 a 9 adultos. Puedes buscar vuelos y hoteles juntos o por separado. Para hoteles hace falta una fecha de salida posterior a la de entrada.'],
    ['¿De dónde vienen las ofertas?', 'Consultamos varias fuentes a la vez, por ejemplo Booking.com, Google Flights y Google Hotels, además de precios en caché de Aviasales. Las actividades vienen de Viator. Solo mostramos ofertas que un proveedor ha entregado de verdad.'],
    ['¿Necesito la IA?', 'No. Puedes rellenar los campos tú mismo. El deseo de viaje, el asesor IA y el plan diario IA son ayudas; revisa los datos que rellenan.'],
    ['¿Puedo reservar y pagar aquí?', 'No. Mostramos y comparamos ofertas y te enviamos al proveedor. La reserva, el pago y la confirmación se hacen allí. Hacer clic en una oferta no es una reserva. En «Mi viaje» ves qué partes te quedan por reservar.'],
    ['¿Qué costes están incluidos?', 'Los importes vienen del proveedor. Antes de reservar, comprueba su precio total para todos los viajeros, equipaje, ocupación de la habitación, tasas y condiciones de cancelación. No garantizamos una visión completa del mercado ni el mejor precio.'],
    ['¿Por qué no veo ofertas o veo un error?', 'Un proveedor puede no estar disponible temporalmente, haber alcanzado su límite diario o no tener nada para la ruta. La búsqueda de vuelos y la de hoteles funcionan por separado. Inténtalo más tarde o cambia la fecha o el aeropuerto.'],
    ['¿Dónde se guardan mis favoritos y «Mi viaje»?', 'Solo en este navegador. No hay cuenta ni sincronización. En dispositivos compartidos, borra las entradas. La navegación privada o borrar los datos del navegador las elimina.'],
    ['¿Ganáis dinero con mi reserva?', 'Con algunos proveedores, sí: si reservas a través de un enlace de socio, podemos recibir una comisión. Tu precio no cambia y el orden de los resultados no depende de ello.'],
    ['¿Y los alquileres vacacionales, los niños y el pago directo?', 'Estas funciones aún no existen. Por ahora la búsqueda está pensada para adultos.'],
    ['¿Quién me ayuda después de reservar?', 'El proveedor con el que reservaste. Sus datos de contacto están en tu confirmación de reserva. Puedes enviarnos comentarios sobre esta web desde nuestra página de contacto.'],
  ],
  moreQuestions: 'Más preguntas ({n})',
  toContact: 'Contacto y avisar de un problema',
  contactTitle: 'Contacto',
  contactIntro: 'Puedes enviarnos preguntas, comentarios o propuestas de colaboración por correo electrónico.',
  contactButton: 'Abrir el correo',
  contactNote: 'El mensaje se crea en tu programa de correo y solo lo envías tú.',
  contactBooked: 'Para un viaje ya reservado, contacta con el proveedor con el que reservaste. Sus datos de contacto están en tu confirmación de reserva. {brand} no crea reservas ni recibe pagos.',
  contactPrivacy: 'No envíes copias de documentos de identidad, datos de tarjetas ni contraseñas. Para informar de un error ayudan la fecha, las opciones de búsqueda elegidas y el mensaje de error mostrado.',
  feedbackTitle: 'Comentarios',
  feedbackIntro: 'Copia esta plantilla en tu correo. Una captura de pantalla puede ayudar; elimina antes los datos personales.',
  feedbackTemplate: 'Dispositivo y navegador:\nFecha y hora:\n¿Qué quería hacer?\n¿Qué pasos seguí?\n¿Qué esperaba?\n¿Qué pasó realmente?\nMensaje de error mostrado:\n¿Qué haría más fácil la planificación?',
  toHelp: 'Ayuda con la búsqueda',
}

const sq: HelpMessages = {
  title: 'Ndihmë',
  quickTitle: 'Si ta gjesh udhëtimin',
  quick: [
    'Shkruaj destinacionin dhe datat e ardhshme të udhëtimit, pastaj nis kërkimin.',
    'Rendit fluturimet sipas çmimit ose kohëzgjatjes dhe përdor filtrat, për shembull për fluturime direkte.',
    'Vendos fluturimin dhe hotelin te «Udhëtimi im». Atje sheh çmimin total dhe çfarë mbetet për të rezervuar.',
    'Hap ofertën te ofruesi dhe kontrollo datat, çmimin total dhe kushtet para se të rezervosh.',
    'Diçka e paqartë ose nuk funksionon? Na shkruaj nga faqja e kontaktit.',
  ],
  faq: [
    ['Si kërkoj një udhëtim?', 'Shkruaj nisjen dhe destinacionin si qytet ose kod aeroporti, zgjidh datat dhe 1–9 të rritur. Mund të kërkosh fluturime dhe hotele bashkë ose veç e veç. Për hotelet duhet një datë largimi pas datës së mbërritjes.'],
    ['Nga vijnë ofertat?', 'Pyesim disa burime njëkohësisht, për shembull Booking.com, Google Flights dhe Google Hotels, si edhe çmime të ruajtura nga Aviasales. Aktivitetet vijnë nga Viator. Tregojmë vetëm oferta që një ofrues i ka dhënë vërtet.'],
    ['A më duhet IA?', 'Jo. Mund t’i plotësosh fushat vetë. Dëshira për udhëtim, këshilltari IA dhe plani ditor IA janë ndihma; kontrollo të dhënat që plotësojnë.'],
    ['A mund të rezervoj dhe paguaj këtu?', 'Jo. Ne tregojmë dhe krahasojmë oferta dhe të dërgojmë te ofruesi. Rezervimi, pagesa dhe konfirmimi bëhen atje. Një klikim mbi ofertë nuk është rezervim. Te «Udhëtimi im» sheh cilat pjesë duhet të rezervosh ende.'],
    ['Cilat kosto përfshihen?', 'Shumat vijnë nga ofruesi. Para rezervimit kontrollo çmimin e tij total për të gjithë udhëtarët, bagazhin, zënien e dhomës, tarifat dhe kushtet e anulimit. Nuk garantojmë një pasqyrë të plotë të tregut as çmimin më të mirë.'],
    ['Pse nuk shoh oferta ose shoh një gabim?', 'Një ofrues mund të jetë përkohësisht i paarritshëm, të ketë arritur kufirin ditor ose të mos ketë asgjë për linjën. Kërkimi i fluturimeve dhe i hoteleve funksionojnë veçmas. Provo më vonë ose ndrysho datën ose aeroportin.'],
    ['Ku ruhen lista ime e preferuar dhe «Udhëtimi im»?', 'Vetëm në këtë shfletues. Nuk ka llogari as sinkronizim. Në pajisje të përbashkëta fshiji hyrjet. Shfletimi privat ose fshirja e të dhënave të shfletuesit i heq ato.'],
    ['A fitoni nga rezervimi im?', 'Me disa ofrues po: nëse rezervon përmes një lidhjeje partneri, mund të marrim një komision. Çmimi yt nuk ndryshon dhe renditja e rezultateve nuk varet nga kjo.'],
    ['Po apartamentet e pushimeve, fëmijët dhe pagesa direkte?', 'Këto funksione nuk ekzistojnë ende. Kërkimi tani për tani është menduar për të rritur.'],
    ['Kush më ndihmon pas rezervimit?', 'Ofruesi te i cili ke rezervuar. Të dhënat e tij të kontaktit janë në konfirmimin e rezervimit. Mendimet për këtë faqe mund t’i dërgosh nga faqja jonë e kontaktit.'],
  ],
  moreQuestions: 'Pyetje të tjera ({n})',
  toContact: 'Kontakt dhe raporto një problem',
  contactTitle: 'Kontakt',
  contactIntro: 'Pyetje, mendime ose kërkesa për partneritet mund të na i dërgosh me e-mail.',
  contactButton: 'Hap programin e e-mailit',
  contactNote: 'Mesazhi krijohet në programin tënd të e-mailit dhe dërgohet vetëm nga ti.',
  contactBooked: 'Për një udhëtim të rezervuar tashmë, drejtohu te ofruesi te i cili ke rezervuar. Të dhënat e tij të kontaktit janë në konfirmimin e rezervimit. {brand} nuk krijon rezervime dhe nuk merr pagesa.',
  contactPrivacy: 'Mos dërgo kopje dokumentesh identiteti, të dhëna kartash ose fjalëkalime. Për raportimin e një gabimi ndihmojnë data, opsionet e kërkimit të zgjedhura dhe mesazhi i gabimit që u shfaq.',
  feedbackTitle: 'Mendime',
  feedbackIntro: 'Kopjoje këtë model në e-mailin tënd. Një pamje ekrani mund të ndihmojë; hiq më parë të dhënat personale.',
  feedbackTemplate: 'Pajisja dhe shfletuesi:\nData dhe ora:\nÇfarë doja të bëja?\nCilët hapa ndoqa?\nÇfarë prisja?\nÇfarë ndodhi në të vërtetë?\nMesazhi i gabimit:\nÇfarë do ta bënte planifikimin më të lehtë?',
  toHelp: 'Ndihmë për kërkimin',
}

const ta: HelpMessages = {
  title: 'உதவி',
  quickTitle: 'உங்கள் பயணத்தைக் கண்டுபிடிப்பது எப்படி',
  quick: [
    'இலக்கையும் வரவிருக்கும் பயணத் தேதிகளையும் உள்ளிட்டு தேடலைத் தொடங்குங்கள்.',
    'விமானங்களை விலை அல்லது பயண நேரப்படி வரிசைப்படுத்தி, நேரடி விமானங்கள் போன்ற வடிகட்டிகளைப் பயன்படுத்துங்கள்.',
    'விமானத்தையும் ஹோட்டலையும் «என் பயணம்» பகுதியில் சேருங்கள். அங்கே மொத்த விலையும் இன்னும் முன்பதிவு செய்ய வேண்டியவையும் தெரியும்.',
    'வழங்குநரிடம் சலுகையைத் திறந்து, முன்பதிவுக்கு முன் தேதிகள், மொத்த விலை மற்றும் நிபந்தனைகளைச் சரிபாருங்கள்.',
    'ஏதாவது புரியவில்லையா அல்லது வேலை செய்யவில்லையா? தொடர்புப் பக்கம் வழியாக எங்களுக்கு எழுதுங்கள்.',
  ],
  faq: [
    ['பயணத்தை எப்படித் தேடுவது?', 'புறப்படும் இடத்தையும் இலக்கையும் நகரம் அல்லது விமான நிலையக் குறியீடாக உள்ளிட்டு, தேதிகளையும் 1–9 பெரியவர்களையும் தேர்ந்தெடுங்கள். விமானங்களையும் ஹோட்டல்களையும் சேர்த்தோ தனித்தனியாகவோ தேடலாம். ஹோட்டலுக்கு செக்-இன் தேதிக்குப் பிறகான செக்-அவுட் தேதி தேவை.'],
    ['சலுகைகள் எங்கிருந்து வருகின்றன?', 'Booking.com, Google Flights, Google Hotels போன்ற பல மூலங்களையும், Aviasales இன் சேமிக்கப்பட்ட விலைகளையும் ஒரே நேரத்தில் கேட்கிறோம். செயல்பாடுகள் Viator இலிருந்து வருகின்றன. ஒரு வழங்குநர் உண்மையில் அளித்த சலுகைகளை மட்டுமே காட்டுகிறோம்.'],
    ['எனக்கு AI தேவையா?', 'இல்லை. புலங்களை நீங்களே நிரப்பலாம். பயண விருப்பம், AI பயண ஆலோசகர், AI நாள் திட்டம் ஆகியவை உதவிகள் மட்டுமே; அவை நிரப்பும் விவரங்களைச் சரிபாருங்கள்.'],
    ['இங்கே முன்பதிவு செய்து பணம் செலுத்த முடியுமா?', 'இல்லை. சலுகைகளைக் காட்டி ஒப்பிட்டு, உங்களை வழங்குநரிடம் அனுப்புகிறோம். முன்பதிவு, கட்டணம், உறுதிப்படுத்தல் அனைத்தும் அங்கேயே நடக்கும். ஒரு சலுகையைக் கிளிக் செய்வது முன்பதிவு அல்ல. «என் பயணம்» இல் இன்னும் முன்பதிவு செய்ய வேண்டியவை தெரியும்.'],
    ['எந்தச் செலவுகள் சேர்க்கப்பட்டுள்ளன?', 'தொகைகள் வழங்குநரிடமிருந்து வருகின்றன. முன்பதிவுக்கு முன் அனைத்துப் பயணிகளுக்கான மொத்த விலை, பயணப்பை, அறை ஒதுக்கீடு, கட்டணங்கள், ரத்து நிபந்தனைகளைச் சரிபாருங்கள். முழுமையான சந்தைப் பார்வையோ சிறந்த விலையோ நாங்கள் உறுதியளிப்பதில்லை.'],
    ['ஏன் சலுகைகள் இல்லை அல்லது பிழை தெரிகிறது?', 'ஒரு வழங்குநர் தற்காலிகமாகக் கிடைக்காமல் இருக்கலாம், தினசரி வரம்பை எட்டியிருக்கலாம் அல்லது அந்த வழித்தடத்துக்கு எதுவும் இல்லாமல் இருக்கலாம். விமானத் தேடலும் ஹோட்டல் தேடலும் தனித்தனியாக இயங்குகின்றன. பிறகு மீண்டும் முயலுங்கள் அல்லது தேதியையோ விமான நிலையத்தையோ மாற்றுங்கள்.'],
    ['என் விருப்பப் பட்டியலும் «என் பயணம்» உம் எங்கே சேமிக்கப்படுகின்றன?', 'இந்த உலாவியில் மட்டுமே. கணக்கும் ஒத்திசைவும் இல்லை. பகிரப்பட்ட சாதனங்களில் பதிவுகளை நீக்குங்கள். தனிப்பட்ட உலாவல் அல்லது உலாவித் தரவை அழித்தல் அவற்றை நீக்கும்.'],
    ['என் முன்பதிவில் நீங்கள் சம்பாதிக்கிறீர்களா?', 'சில வழங்குநர்களிடம் ஆம்: கூட்டாளர் இணைப்பு வழியாக முன்பதிவு செய்தால் எங்களுக்குக் கமிஷன் கிடைக்கலாம். உங்கள் விலை மாறாது, முடிவுகளின் வரிசையும் அதைச் சார்ந்தது அல்ல.'],
    ['விடுமுறை வீடுகள், குழந்தைகள், நேரடிக் கட்டணம் பற்றி என்ன?', 'இந்த வசதிகள் இன்னும் இல்லை. தற்போது தேடல் பெரியவர்களுக்காக வடிவமைக்கப்பட்டுள்ளது.'],
    ['முன்பதிவுக்குப் பிறகு யார் உதவுவார்?', 'நீங்கள் முன்பதிவு செய்த வழங்குநர். அவரது தொடர்பு விவரங்கள் முன்பதிவு உறுதிப்படுத்தலில் உள்ளன. இந்த இணையதளம் பற்றிய கருத்துகளை எங்கள் தொடர்புப் பக்கம் வழியாக அனுப்பலாம்.'],
  ],
  moreQuestions: 'மேலும் கேள்விகள் ({n})',
  toContact: 'தொடர்பு மற்றும் பிழையைப் புகாரளி',
  contactTitle: 'தொடர்பு',
  contactIntro: 'கேள்விகள், கருத்துகள் அல்லது கூட்டாண்மைக் கோரிக்கைகளை மின்னஞ்சல் மூலம் அனுப்பலாம்.',
  contactButton: 'மின்னஞ்சல் செயலியைத் திற',
  contactNote: 'செய்தி உங்கள் மின்னஞ்சல் செயலியில் உருவாக்கப்படுகிறது, நீங்களே அதை அனுப்புகிறீர்கள்.',
  contactBooked: 'ஏற்கனவே முன்பதிவு செய்த பயணத்துக்கு, நீங்கள் முன்பதிவு செய்த வழங்குநரைத் தொடர்பு கொள்ளுங்கள். அவரது தொடர்பு விவரங்கள் முன்பதிவு உறுதிப்படுத்தலில் உள்ளன. {brand} முன்பதிவுகளை உருவாக்குவதில்லை, கட்டணங்களைப் பெறுவதில்லை.',
  contactPrivacy: 'அடையாள அட்டை நகல்கள், அட்டை விவரங்கள் அல்லது கடவுச்சொற்களை அனுப்ப வேண்டாம். பிழை அறிக்கைக்கு தேதி, தேர்ந்தெடுத்த தேடல் விருப்பங்கள், காட்டப்பட்ட பிழைச் செய்தி ஆகியவை உதவும்.',
  feedbackTitle: 'கருத்து',
  feedbackIntro: 'இந்த வார்ப்புருவை உங்கள் மின்னஞ்சலில் நகலெடுங்கள். திரைப்பிடிப்பு உதவலாம்; முதலில் தனிப்பட்ட தரவை நீக்குங்கள்.',
  feedbackTemplate: 'சாதனமும் உலாவியும்:\nதேதி மற்றும் நேரம்:\nநான் என்ன செய்ய விரும்பினேன்?\nஎந்தப் படிகளைச் செய்தேன்?\nநான் என்ன எதிர்பார்த்தேன்?\nஉண்மையில் என்ன நடந்தது?\nகாட்டப்பட்ட பிழைச் செய்தி:\nதிட்டமிடலை எளிதாக்குவது எது?',
  toHelp: 'தேடலுக்கான உதவி',
}

export const HELP_MESSAGES: Record<Locale, HelpMessages> = { de, en, nl, fr, it, es, sq, ta }
