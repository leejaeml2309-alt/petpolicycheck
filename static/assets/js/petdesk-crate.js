/* Pet Desk Enterprise · IATA crate size (2026-12-06). Calculator, white-label printable sheet (agency logo + name)
   and "save to client file". Shown on Enterprise accounts only. The formula is IATA Live Animals Regulations,
   Container Requirement 1 (dogs and cats), 52nd edition, January 2026:
   length = A + 1/2 B, width = C x 2, height = D + bedding, snub-nosed breeds 10% larger.
   https://www.iata.org/contentassets/b0016da92c86449f850fe9560827bbea/pet-container-requirements.pdf
   A saved crate is recomputed by the Edge Function (crate.ts); this file only renders. */
(function(){
'use strict';
var STR={
en:{h:"IATA crate size",lead:"Measure the pet standing, in cm, for an IATA crate size and a logo sheet.",lead_full:"Measure the pet standing up, in centimetres. The calculator applies the IATA formula for dogs and cats, suggests a crate size and prints a sheet with your agency logo.",
pet:"Pet name",file:"Client file",file_pick:"Choose a client file",file_none:"Create a client file first to save a crate size to it.",
A:"A · Length: tip of the nose to the base of the tail",B:"B · Height: floor to the elbow",C:"C · Width across the shoulders or the widest point",D:"D · Height standing: floor to the top of the head or the ear tips",
bed:"Bedding thickness (cm)",kg:"Pet weight in kg (optional)",snub:"Snub-nosed breed (IATA asks for a 10% larger crate)",calc:"Calculate",
res_h:"Minimum inside size of the crate",len:"Length",wid:"Width",hei:"Height",
formula:"IATA formula: length = A + ½ B, width = C × 2, height = D + bedding.",snub_on:"Snub-nosed breed: each size is 10% larger.",
rec:"Suggested crate: Series {n}",rec_dims:"Inside {i} · outside {o}",rec_custom:"No standard plastic crate is large enough: a custom-built crate is needed.",
rec_note:"Series sizes are Petmate Sky Kennel inside measurements. Other brands differ: compare the inside measurements of the crate.",
w_h:"Weight",w_pet:"Pet weight: {kg} kg. Airlines check the total weight of the pet and the crate.",w_none:"Add the pet's weight to check the airline's weight limit (pet and crate together).",
w_14:"Over 14 kg: IATA requires the pet to travel alone in its crate.",
w_vol:"Volume weight of this crate: {v} kg (outside length × width × height in cm ÷ 6000). For cargo, airlines usually charge the higher of the real weight and the volume weight.",
disc:"The airline may have stricter rules. Confirm the crate size and weight with the airline before booking.",
src:"Source: IATA Live Animals Regulations, Container Requirement 1 (dogs and cats), 52nd edition, January 2026.",
sheet_btn:"Show printable sheet",print:"Print / Save PDF",save:"Save to client file",saved:"Saved to client file {ref}.",
saved_h:"Crate sizes saved in this client file",saved_none:"No crate size saved in this client file yet.",open_sheet:"Sheet",
sheet_h:"Crate size sheet",s_pet:"Pet",s_file:"Client file",s_date:"Date",s_meas:"Pet measurements",s_snub:"Snub-nosed breed",s_yes:"yes",s_by:"Prepared by {agency}",
err_meas:"Enter A, B, C and D in centimetres (numbers above 0).",err_file:"Choose a client file first.",err_save:"The crate size could not be saved. Please try again in a minute."},
fr:{h:"Taille de caisse IATA",lead:"Mesurez l'animal debout, en cm, pour une taille de caisse IATA et une fiche logo.",lead_full:"Mesurez l'animal debout, en centimètres. Le calculateur applique la formule IATA pour les chiens et les chats, propose une taille de caisse et imprime une fiche avec le logo de votre agence.",
pet:"Nom de l'animal",file:"Dossier client",file_pick:"Choisissez un dossier client",file_none:"Créez d'abord un dossier client pour y enregistrer une taille de caisse.",
A:"A · Longueur : du bout du nez à la base de la queue",B:"B · Hauteur : du sol au coude",C:"C · Largeur aux épaules ou au point le plus large",D:"D · Hauteur debout : du sol au sommet de la tête ou au bout des oreilles",
bed:"Épaisseur de la litière (cm)",kg:"Poids de l'animal en kg (facultatif)",snub:"Race à museau court (l'IATA demande une caisse 10 % plus grande)",calc:"Calculer",
res_h:"Taille intérieure minimale de la caisse",len:"Longueur",wid:"Largeur",hei:"Hauteur",
formula:"Formule IATA : longueur = A + ½ B, largeur = C × 2, hauteur = D + litière.",snub_on:"Race à museau court : chaque dimension est 10 % plus grande.",
rec:"Caisse proposée : Series {n}",rec_dims:"Intérieur {i} · extérieur {o}",rec_custom:"Aucune caisse standard en plastique n'est assez grande : il faut une caisse sur mesure.",
rec_note:"Les tailles Series sont les dimensions intérieures des caisses Petmate Sky Kennel. Les autres marques diffèrent : comparez les dimensions intérieures de la caisse.",
w_h:"Poids",w_pet:"Poids de l'animal : {kg} kg. Les compagnies contrôlent le poids total de l'animal et de la caisse.",w_none:"Ajoutez le poids de l'animal pour vérifier la limite de poids de la compagnie (animal et caisse ensemble).",
w_14:"Plus de 14 kg : l'IATA exige que l'animal voyage seul dans sa caisse.",
w_vol:"Poids volumétrique de cette caisse : {v} kg (longueur × largeur × hauteur extérieures en cm ÷ 6000). En fret, les compagnies facturent en général le plus élevé du poids réel et du poids volumétrique.",
disc:"La compagnie peut avoir des règles plus strictes. Confirmez la taille et le poids de la caisse auprès de la compagnie avant de réserver.",
src:"Source : IATA, Live Animals Regulations, Container Requirement 1 (chiens et chats), 52e édition, janvier 2026.",
sheet_btn:"Afficher la fiche imprimable",print:"Imprimer / Enregistrer en PDF",save:"Enregistrer dans le dossier client",saved:"Enregistré dans le dossier client {ref}.",
saved_h:"Tailles de caisse enregistrées dans ce dossier client",saved_none:"Aucune taille de caisse enregistrée dans ce dossier client pour le moment.",open_sheet:"Fiche",
sheet_h:"Fiche taille de caisse",s_pet:"Animal",s_file:"Dossier client",s_date:"Date",s_meas:"Mesures de l'animal",s_snub:"Race à museau court",s_yes:"oui",s_by:"Préparé par {agency}",
err_meas:"Saisissez A, B, C et D en centimètres (nombres supérieurs à 0).",err_file:"Choisissez d'abord un dossier client.",err_save:"La taille de caisse n'a pas pu être enregistrée. Réessayez dans une minute."},
es:{h:"Tamaño de caja IATA",lead:"Mida a la mascota de pie, en cm, para un tamaño de caja IATA y una ficha con logo.",lead_full:"Mida a la mascota de pie, en centímetros. La calculadora aplica la fórmula de la IATA para perros y gatos, propone un tamaño de caja e imprime una ficha con el logotipo de su agencia.",
pet:"Nombre de la mascota",file:"Expediente de cliente",file_pick:"Elija un expediente de cliente",file_none:"Cree primero un expediente de cliente para guardar en él un tamaño de caja.",
A:"A · Largo: de la punta de la nariz a la base de la cola",B:"B · Alto: del suelo al codo",C:"C · Ancho de los hombros o del punto más ancho",D:"D · Alto de pie: del suelo a la parte superior de la cabeza o la punta de las orejas",
bed:"Grosor de la cama (cm)",kg:"Peso de la mascota en kg (opcional)",snub:"Raza de hocico chato (la IATA pide una caja un 10 % más grande)",calc:"Calcular",
res_h:"Tamaño interior mínimo de la caja",len:"Largo",wid:"Ancho",hei:"Alto",
formula:"Fórmula de la IATA: largo = A + ½ B, ancho = C × 2, alto = D + cama.",snub_on:"Raza de hocico chato: cada medida es un 10 % mayor.",
rec:"Caja propuesta: Series {n}",rec_dims:"Interior {i} · exterior {o}",rec_custom:"Ninguna caja estándar de plástico es lo bastante grande: se necesita una caja a medida.",
rec_note:"Las tallas Series son las medidas interiores de las cajas Petmate Sky Kennel. Otras marcas varían: compare las medidas interiores de la caja.",
w_h:"Peso",w_pet:"Peso de la mascota: {kg} kg. Las aerolíneas controlan el peso total de la mascota y la caja.",w_none:"Añada el peso de la mascota para comprobar el límite de peso de la aerolínea (mascota y caja juntas).",
w_14:"Más de 14 kg: la IATA exige que la mascota viaje sola en su caja.",
w_vol:"Peso volumétrico de esta caja: {v} kg (largo × ancho × alto exteriores en cm ÷ 6000). En carga, las aerolíneas suelen cobrar el mayor entre el peso real y el peso volumétrico.",
disc:"La aerolínea puede tener normas más estrictas. Confirme el tamaño y el peso de la caja con la aerolínea antes de reservar.",
src:"Fuente: IATA, Live Animals Regulations, Container Requirement 1 (perros y gatos), 52.ª edición, enero de 2026.",
sheet_btn:"Mostrar la ficha imprimible",print:"Imprimir / Guardar PDF",save:"Guardar en el expediente",saved:"Guardado en el expediente {ref}.",
saved_h:"Tamaños de caja guardados en este expediente",saved_none:"Todavía no hay ningún tamaño de caja guardado en este expediente.",open_sheet:"Ficha",
sheet_h:"Ficha de tamaño de caja",s_pet:"Mascota",s_file:"Expediente de cliente",s_date:"Fecha",s_meas:"Medidas de la mascota",s_snub:"Raza de hocico chato",s_yes:"sí",s_by:"Preparado por {agency}",
err_meas:"Introduzca A, B, C y D en centímetros (números mayores que 0).",err_file:"Elija primero un expediente de cliente.",err_save:"No se pudo guardar el tamaño de caja. Inténtelo de nuevo en un minuto."},
de:{h:"IATA-Boxengröße",lead:"Messen Sie das Tier im Stehen, in cm, für eine IATA-Box und ein Logo-Blatt.",lead_full:"Messen Sie das Tier im Stehen, in Zentimetern. Der Rechner wendet die IATA-Formel für Hunde und Katzen an, schlägt eine Boxengröße vor und druckt ein Blatt mit dem Logo Ihrer Agentur.",
pet:"Name des Tieres",file:"Kundenakte",file_pick:"Kundenakte wählen",file_none:"Erstellen Sie zuerst eine Kundenakte, um darin eine Boxengröße zu speichern.",
A:"A · Länge: Nasenspitze bis Schwanzansatz",B:"B · Höhe: Boden bis Ellenbogen",C:"C · Breite über die Schultern oder an der breitesten Stelle",D:"D · Höhe im Stehen: Boden bis Oberkante Kopf oder Ohrenspitzen",
bed:"Dicke der Einstreu (cm)",kg:"Gewicht des Tieres in kg (optional)",snub:"Kurzköpfige Rasse (die IATA verlangt eine 10 % größere Box)",calc:"Berechnen",
res_h:"Mindest-Innenmaß der Box",len:"Länge",wid:"Breite",hei:"Höhe",
formula:"IATA-Formel: Länge = A + ½ B, Breite = C × 2, Höhe = D + Einstreu.",snub_on:"Kurzköpfige Rasse: jedes Maß ist 10 % größer.",
rec:"Empfohlene Box: Series {n}",rec_dims:"Innen {i} · außen {o}",rec_custom:"Keine Standard-Kunststoffbox ist groß genug: eine Box nach Maß ist nötig.",
rec_note:"Die Series-Größen sind die Innenmaße der Petmate Sky Kennel Boxen. Andere Marken weichen ab: vergleichen Sie die Innenmaße der Box.",
w_h:"Gewicht",w_pet:"Gewicht des Tieres: {kg} kg. Die Airlines prüfen das Gesamtgewicht von Tier und Box.",w_none:"Geben Sie das Gewicht des Tieres an, um das Gewichtslimit der Airline zu prüfen (Tier und Box zusammen).",
w_14:"Über 14 kg: Die IATA verlangt, dass das Tier allein in seiner Box reist.",
w_vol:"Volumengewicht dieser Box: {v} kg (Außenmaße Länge × Breite × Höhe in cm ÷ 6000). Bei Fracht berechnen Airlines meist den höheren Wert aus tatsächlichem Gewicht und Volumengewicht.",
disc:"Die Airline kann strengere Regeln haben. Bestätigen Sie Größe und Gewicht der Box vor der Buchung bei der Airline.",
src:"Quelle: IATA, Live Animals Regulations, Container Requirement 1 (Hunde und Katzen), 52. Ausgabe, Januar 2026.",
sheet_btn:"Druckblatt anzeigen",print:"Drucken / Als PDF speichern",save:"In der Kundenakte speichern",saved:"In der Kundenakte {ref} gespeichert.",
saved_h:"In dieser Kundenakte gespeicherte Boxengrößen",saved_none:"In dieser Kundenakte ist noch keine Boxengröße gespeichert.",open_sheet:"Blatt",
sheet_h:"Blatt Boxengröße",s_pet:"Tier",s_file:"Kundenakte",s_date:"Datum",s_meas:"Maße des Tieres",s_snub:"Kurzköpfige Rasse",s_yes:"ja",s_by:"Erstellt von {agency}",
err_meas:"Geben Sie A, B, C und D in Zentimetern ein (Zahlen größer als 0).",err_file:"Wählen Sie zuerst eine Kundenakte.",err_save:"Die Boxengröße konnte nicht gespeichert werden. Bitte versuchen Sie es in einer Minute erneut."},
it:{h:"Misura del trasportino IATA",lead:"Misuri l'animale in piedi, in cm, per una misura IATA e una scheda con il Suo logo.",lead_full:"Misuri l'animale in piedi, in centimetri. Il calcolatore applica la formula IATA per cani e gatti, propone una misura di trasportino e stampa una scheda con il logo della Sua agenzia.",
pet:"Nome dell'animale",file:"Fascicolo cliente",file_pick:"Scelga un fascicolo cliente",file_none:"Crei prima un fascicolo cliente per salvarvi una misura di trasportino.",
A:"A · Lunghezza: dalla punta del naso alla base della coda",B:"B · Altezza: dal pavimento al gomito",C:"C · Larghezza alle spalle o nel punto più largo",D:"D · Altezza in piedi: dal pavimento alla sommità della testa o alla punta delle orecchie",
bed:"Spessore della lettiera (cm)",kg:"Peso dell'animale in kg (facoltativo)",snub:"Razza brachicefala (la IATA chiede un trasportino più grande del 10%)",calc:"Calcola",
res_h:"Misura interna minima del trasportino",len:"Lunghezza",wid:"Larghezza",hei:"Altezza",
formula:"Formula IATA: lunghezza = A + ½ B, larghezza = C × 2, altezza = D + lettiera.",snub_on:"Razza brachicefala: ogni misura è più grande del 10%.",
rec:"Trasportino proposto: Series {n}",rec_dims:"Interno {i} · esterno {o}",rec_custom:"Nessun trasportino standard in plastica è abbastanza grande: serve un trasportino su misura.",
rec_note:"Le misure Series sono le misure interne dei trasportini Petmate Sky Kennel. Altre marche sono diverse: confronti le misure interne del trasportino.",
w_h:"Peso",w_pet:"Peso dell'animale: {kg} kg. Le compagnie controllano il peso totale di animale e trasportino.",w_none:"Aggiunga il peso dell'animale per verificare il limite di peso della compagnia (animale e trasportino insieme).",
w_14:"Oltre 14 kg: la IATA richiede che l'animale viaggi da solo nel suo trasportino.",
w_vol:"Peso volumetrico di questo trasportino: {v} kg (lunghezza × larghezza × altezza esterne in cm ÷ 6000). Per il cargo, le compagnie di solito fatturano il maggiore tra peso reale e peso volumetrico.",
disc:"La compagnia può avere regole più severe. Confermi misura e peso del trasportino con la compagnia prima di prenotare.",
src:"Fonte: IATA, Live Animals Regulations, Container Requirement 1 (cani e gatti), 52ª edizione, gennaio 2026.",
sheet_btn:"Mostra la scheda stampabile",print:"Stampa / Salva PDF",save:"Salva nel fascicolo cliente",saved:"Salvato nel fascicolo cliente {ref}.",
saved_h:"Misure di trasportino salvate in questo fascicolo",saved_none:"Nessuna misura di trasportino salvata in questo fascicolo per ora.",open_sheet:"Scheda",
sheet_h:"Scheda misura del trasportino",s_pet:"Animale",s_file:"Fascicolo cliente",s_date:"Data",s_meas:"Misure dell'animale",s_snub:"Razza brachicefala",s_yes:"sì",s_by:"Preparato da {agency}",
err_meas:"Inserisca A, B, C e D in centimetri (numeri maggiori di 0).",err_file:"Scelga prima un fascicolo cliente.",err_save:"Non è stato possibile salvare la misura del trasportino. Riprovi tra un minuto."},
ja:{h:"IATAクレートサイズ",lead:"立位をcmで測り、犬・猫のIATAでクレートサイズとロゴ入りシートを提案します。",lead_full:"ペットを立たせた状態でセンチメートル単位で測ってください。犬と猫のためのIATAの計算式でクレートサイズを提案し、代理店のロゴ入りシートを印刷できます。",
pet:"ペットの名前",file:"お客様ファイル",file_pick:"お客様ファイルを選択",file_none:"クレートサイズを保存するには、先にお客様ファイルを作成してください。",
A:"A・体長：鼻先から尾の付け根まで",B:"B・高さ：床から肘まで",C:"C・肩幅または体の最も広い部分の幅",D:"D・立った時の高さ：床から頭頂部または耳の先まで",
bed:"敷物の厚さ（cm）",kg:"ペットの体重（kg・任意）",snub:"短頭種（IATAでは10%大きいクレートが必要）",calc:"計算する",
res_h:"クレートの最小内寸",len:"長さ",wid:"幅",hei:"高さ",
formula:"IATAの計算式：長さ = A + ½ B、幅 = C × 2、高さ = D + 敷物。",snub_on:"短頭種：各寸法を10%大きくしています。",
rec:"おすすめのクレート：Series {n}",rec_dims:"内寸 {i}・外寸 {o}",rec_custom:"標準のプラスチック製クレートでは足りません。特注のクレートが必要です。",
rec_note:"Seriesのサイズは Petmate Sky Kennel の内寸です。メーカーによって異なるため、クレートの内寸を比べてください。",
w_h:"重量",w_pet:"ペットの体重：{kg} kg。航空会社はペットとクレートを合わせた総重量を確認します。",w_none:"ペットの体重を入力すると、航空会社の重量制限（ペットとクレートの合計）を確認できます。",
w_14:"14 kgを超える場合：IATAではクレートに1頭だけで入れる必要があります。",
w_vol:"このクレートの容積重量：{v} kg（外寸の長さ × 幅 × 高さ（cm）÷ 6000）。貨物では通常、実重量と容積重量の大きい方で料金が計算されます。",
disc:"航空会社によってはさらに厳しい規定があります。予約前にクレートのサイズと重量を航空会社に確認してください。",
src:"出典：IATA Live Animals Regulations、Container Requirement 1（犬と猫）、第52版、2026年1月。",
sheet_btn:"印刷用シートを表示",print:"印刷 / PDFを保存",save:"お客様ファイルに保存",saved:"お客様ファイル {ref} に保存しました。",
saved_h:"このお客様ファイルに保存したクレートサイズ",saved_none:"このお客様ファイルにはまだクレートサイズが保存されていません。",open_sheet:"シート",
sheet_h:"クレートサイズシート",s_pet:"ペット",s_file:"お客様ファイル",s_date:"日付",s_meas:"ペットの寸法",s_snub:"短頭種",s_yes:"はい",s_by:"作成：{agency}",
err_meas:"A、B、C、Dをセンチメートルで入力してください（0より大きい数値）。",err_file:"先にお客様ファイルを選択してください。",err_save:"クレートサイズを保存できませんでした。1分後にもう一度お試しください。"},
ko:{h:"IATA 켄넬 크기",lead:"반려동물이 선 자세에서 센티미터 단위로 재십시오. 개와 고양이용 IATA 공식을 적용해 켄넬 크기를 제안하고, 여행사 로고가 들어간 시트를 인쇄합니다.",
pet:"반려동물 이름",file:"고객 파일",file_pick:"고객 파일 선택",file_none:"켄넬 크기를 저장하려면 먼저 고객 파일을 만드십시오.",
A:"A · 길이: 코끝부터 꼬리 시작 부분까지",B:"B · 높이: 바닥부터 팔꿈치까지",C:"C · 어깨 너비 또는 가장 넓은 부분의 너비",D:"D · 선 자세의 높이: 바닥부터 머리 꼭대기 또는 귀 끝까지",
bed:"깔개 두께(cm)",kg:"반려동물 체중(kg, 선택)",snub:"단두종(IATA는 10% 더 큰 켄넬을 요구합니다)",calc:"계산하기",
res_h:"켄넬 최소 내부 크기",len:"길이",wid:"너비",hei:"높이",
formula:"IATA 공식: 길이 = A + ½ B, 너비 = C × 2, 높이 = D + 깔개.",snub_on:"단두종: 각 치수를 10% 크게 했습니다.",
rec:"추천 켄넬: Series {n}",rec_dims:"내부 {i} · 외부 {o}",rec_custom:"표준 플라스틱 켄넬로는 충분하지 않습니다. 맞춤 제작 켄넬이 필요합니다.",
rec_note:"Series 크기는 Petmate Sky Kennel의 내부 치수입니다. 브랜드마다 다르므로 켄넬의 내부 치수를 비교하십시오.",
w_h:"무게",w_pet:"반려동물 체중: {kg} kg. 항공사는 반려동물과 켄넬을 합한 총무게를 확인합니다.",w_none:"반려동물 체중을 입력하면 항공사 무게 제한(반려동물과 켄넬 합계)을 확인할 수 있습니다.",
w_14:"14 kg 초과: IATA는 반려동물이 켄넬에 혼자 타도록 요구합니다.",
w_vol:"이 켄넬의 부피 무게: {v} kg(외부 길이 × 너비 × 높이(cm) ÷ 6000). 화물의 경우 항공사는 보통 실제 무게와 부피 무게 중 큰 값으로 요금을 매깁니다.",
disc:"항공사 규정이 더 엄격할 수 있습니다. 예약 전에 켄넬 크기와 무게를 항공사에 확인하십시오.",
src:"출처: IATA Live Animals Regulations, Container Requirement 1(개와 고양이), 제52판, 2026년 1월.",
sheet_btn:"인쇄용 시트 보기",print:"인쇄 / PDF 저장",save:"고객 파일에 저장",saved:"고객 파일 {ref}에 저장했습니다.",
saved_h:"이 고객 파일에 저장된 켄넬 크기",saved_none:"이 고객 파일에 저장된 켄넬 크기가 아직 없습니다.",open_sheet:"시트",
sheet_h:"켄넬 크기 시트",s_pet:"반려동물",s_file:"고객 파일",s_date:"날짜",s_meas:"반려동물 치수",s_snub:"단두종",s_yes:"예",s_by:"작성: {agency}",
err_meas:"A, B, C, D를 센티미터로 입력하십시오(0보다 큰 숫자).",err_file:"먼저 고객 파일을 선택하십시오.",err_save:"켄넬 크기를 저장하지 못했습니다. 1분 후 다시 시도하십시오."}
};
var L=document.documentElement.getAttribute('data-desk-lang')||'en';var S=STR[L]||STR.en;
function t(k,v){var s=S[k]||STR.en[k]||'';if(v)Object.keys(v).forEach(function(x){s=s.split('{'+x+'}').join(v[x]);});return s;}
function moreLbl(){return {en:"More details",es:"Más detalles",fr:"Plus de détails",de:"Mehr Details",it:"Altri dettagli",ja:"詳細を表示"}[L]||"More details";}
function leadBlock(){var h='<p class="pd-lead">'+esc(t('lead'))+'</p>';if(S.lead_full)h+='<details class="pd-more"><summary>'+esc(moreLbl())+'</summary><p>'+esc(S.lead_full)+'</p></details>';return h;}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function $(s,r){return (r||document).querySelector(s);}
var LOC=L==='en'?'en-US':L;
function nf(x){try{return Number(x).toLocaleString(LOC,{maximumFractionDigits:1});}catch(e){return String(Math.round(x*10)/10);}}
function dims(a){return a.map(nf).join(' × ')+' cm';}
function inch(cm){return nf(cm/2.54)+' in';}
/* same table and rules as crate.ts (Petmate Sky Kennel, inches) */
var IN=2.54,SERIES=[{n:100,i:[18.75,13.5,14.5],e:[21,16,15]},{n:200,i:[24.25,18.25,19.5],e:[28,20.5,21.5]},{n:300,i:[29.5,19.75,23.5],e:[32,22.5,24]},
  {n:400,i:[32.5,22,26],e:[36,25,27]},{n:500,i:[36.25,24.75,28.8],e:[40,27,30]},{n:700,i:[44,29,32.5],e:[48,32,35]}];
function up1(x){return Math.ceil(x*10-1e-9)/10;}function r1(x){return Math.round(x*10)/10;}
function size(m){var k=m.snub?1.1:1,Lc=up1((m.A+m.B/2)*k),W=up1(m.C*2*k),H=up1((m.D+m.bedding)*k);
  var s=null;for(var j=0;j<SERIES.length;j++){var x=SERIES[j];if(x.i[0]*IN>=Lc-1e-9&&x.i[1]*IN>=W-1e-9&&x.i[2]*IN>=H-1e-9){s=x;break;}}
  var cm=function(a){return a.map(function(v){return r1(v*IN);});},out=s?cm(s.e):null;
  return {L:Lc,W:W,H:H,series:s?s.n:null,inside_cm:s?cm(s.i):null,outside_cm:out,volume_kg:out?r1(out[0]*out[1]*out[2]/6000):null,over14:m.kg!==null&&m.kg>14};}
function num(v,min,max){v=String(v==null?'':v).trim().replace(',','.');if(v==='')return null;var n=Number(v);return isFinite(n)&&n>=min&&n<=max?Math.round(n*10)/10:NaN;}

var API=null,ACC=null,LAST=null,LOGO=null,LOGO_DONE=false;
function field(id,label,ph,extra){return '<label for="'+id+'">'+esc(label)+'<input type="text" inputmode="decimal" id="'+id+'" autocomplete="off" placeholder="'+esc(ph)+'"'+(extra||'')+'></label>';}
function build(){
  if($('#pd-crate-card'))return;var anchor=$('.pd-gen-card');if(!anchor)return;
  var c=document.createElement('section');c.className='pd-card pd-pro-only pd-crate';c.id='pd-crate-card';c.hidden=true;c.setAttribute('aria-labelledby','pd-crate-h');
  c.innerHTML='<h2 class="pd-h2" id="pd-crate-h">'+esc(t('h'))+'</h2>'+leadBlock()+
    '<div class="pd-grid"><div class="wide pd-crate-filewrap"><label for="pd-crate-file">'+esc(t('file'))+'<select id="pd-crate-file"></select></label><p class="fine" id="pd-crate-file-hint" hidden></p></div>'+field('pd-crate-pet',t('pet'),'','  maxlength="40" inputmode="text"').replace('inputmode="decimal" ','')+'</div>'+
    '<div class="pd-grid">'+field('pd-crate-A',t('A'),'60')+field('pd-crate-B',t('B'),'22')+field('pd-crate-C',t('C'),'22')+field('pd-crate-D',t('D'),'42')+'</div>'+
    '<div class="pd-grid">'+field('pd-crate-bed',t('bed'),'5',' value="5"')+field('pd-crate-kg',t('kg'),'14')+
    '<label class="pd-chk wide" for="pd-crate-snub"><input type="checkbox" id="pd-crate-snub"> '+esc(t('snub'))+'</label></div>'+
    '<p class="pd-actions"><button class="btn-pro pri" type="button" id="pd-crate-calc">'+esc(t('calc'))+'</button></p>'+
    '<p class="pd-msg err" id="pd-crate-msg" role="alert" hidden></p>'+
    '<div id="pd-crate-out" hidden aria-live="polite"></div>'+
    '<p class="pd-actions" id="pd-crate-acts" hidden><button class="btn-pro ghost" type="button" id="pd-crate-sheetbtn">'+esc(t('sheet_btn'))+'</button> <button class="btn-pro ghost" type="button" id="pd-crate-save">'+esc(t('save'))+'</button> <span class="pd-msg ok" id="pd-crate-ok" hidden></span></p>'+
    '<div class="pd-crate-sheetwrap" id="pd-crate-sheetwrap" hidden><div id="pd-crate-sheet"></div><p class="pd-actions"><button class="btn-pro pri" type="button" id="pd-crate-print">'+esc(t('print'))+'</button></p></div>'+
    '<h3 class="pd-h3">'+esc(t('saved_h'))+'</h3><ul class="pd-list" id="pd-crate-list"></ul><p class="fine" id="pd-crate-none">'+esc(t('saved_none'))+'</p>'+
    '<p class="fine">'+esc(t('disc'))+'</p><p class="fine">'+esc(t('src'))+'</p>';
  anchor.insertAdjacentElement('afterend',c);
  $('#pd-crate-calc').addEventListener('click',calc);
  $('#pd-crate-save').addEventListener('click',saveCrate);
  $('#pd-crate-sheetbtn').addEventListener('click',function(){showSheet(LAST);});
  $('#pd-crate-print').addEventListener('click',printSheet);
  $('#pd-crate-file').addEventListener('change',function(){fillPet();loadList();});
}
function files(){return (ACC&&ACC.passports)||[];}
function fillFiles(){
  var sel=$('#pd-crate-file');if(!sel)return;var cur=sel.value;var fs=files();
  sel.innerHTML='<option value="">'+esc(t('file_pick'))+'</option>'+fs.map(function(p){
    var lbl=p.ref+' · '+(p.pet_name?p.pet_name+' · ':'')+p.route.from+' → '+p.route.to+(p.client_ref?' · '+p.client_ref:'');
    return '<option value="'+esc(p.ref)+'">'+esc(lbl)+'</option>';}).join('');
  if(cur&&fs.some(function(p){return p.ref===cur;}))sel.value=cur;
  var hint=document.getElementById('pd-crate-file-hint');
  if(hint){hint.textContent=fs.length?'':t('file_none');hint.hidden=!!fs.length;}
}
function fillPet(){var ref=$('#pd-crate-file').value,p=files().filter(function(x){return x.ref===ref;})[0];var pe=$('#pd-crate-pet');if(p&&p.pet_name&&!pe.value)pe.value=p.pet_name;}
function read(){
  var m={A:num($('#pd-crate-A').value,1,300),B:num($('#pd-crate-B').value,1,300),C:num($('#pd-crate-C').value,1,300),D:num($('#pd-crate-D').value,1,300),
    bedding:num($('#pd-crate-bed').value,0,30),kg:num($('#pd-crate-kg').value,0.1,150),snub:$('#pd-crate-snub').checked};
  if(m.bedding===null)m.bedding=0;
  if([m.A,m.B,m.C,m.D].some(function(v){return v===null||isNaN(v);})||isNaN(m.bedding)||(m.kg!==null&&isNaN(m.kg)))return null;
  return m;
}
function msg(txt){var e=$('#pd-crate-msg');e.textContent=txt||'';e.hidden=!txt;}
function resultHtml(m,r){
  var h='<div class="pd-crate-res"><h3 class="pd-h3">'+esc(t('res_h'))+'</h3><ul class="pd-crate-dims">'+
    [['len',r.L],['wid',r.W],['hei',r.H]].map(function(x){return '<li><span>'+esc(t(x[0]))+'</span><b>'+esc(nf(x[1]))+' cm</b><small>'+esc(inch(x[1]))+'</small></li>';}).join('')+'</ul>'+
    '<p class="fine">'+esc(t('formula'))+(m.snub?' '+esc(t('snub_on')):'')+'</p>';
  h+='<p class="pd-crate-rec"><b>'+esc(r.series?t('rec',{n:r.series}):t('rec_custom'))+'</b>'+(r.series?'<br>'+esc(t('rec_dims',{i:dims(r.inside_cm),o:dims(r.outside_cm)})):'')+'</p>';
  if(r.series)h+='<p class="fine">'+esc(t('rec_note'))+'</p>';
  h+='<h3 class="pd-h3">'+esc(t('w_h'))+'</h3><ul class="pd-list">';
  h+='<li>'+esc(m.kg!==null?t('w_pet',{kg:nf(m.kg)}):t('w_none'))+'</li>';
  if(r.over14)h+='<li>'+esc(t('w_14'))+'</li>';
  if(r.volume_kg!==null)h+='<li>'+esc(t('w_vol',{v:nf(r.volume_kg)}))+'</li>';
  return h+'</ul></div>';
}
function calc(){
  var m=read();if(!m){msg(t('err_meas'));$('#pd-crate-out').hidden=true;$('#pd-crate-acts').hidden=true;return;}
  msg('');var r=size(m);LAST={m:m,r:r,pet:$('#pd-crate-pet').value.trim(),ref:$('#pd-crate-file').value,date:new Date().toISOString()};
  var o=$('#pd-crate-out');o.innerHTML=resultHtml(m,r);o.hidden=false;$('#pd-crate-acts').hidden=false;$('#pd-crate-ok').hidden=true;
  if(!$('#pd-crate-sheetwrap').hidden)showSheet(LAST);
}
function getLogo(){
  if(LOGO_DONE||!API)return Promise.resolve(LOGO);
  return API.call('logo-get').then(function(j){LOGO_DONE=true;LOGO=(j&&j._status===200&&j.logo_data_url)||null;return LOGO;});
}
function fmtDate(iso){try{return new Date(iso).toLocaleDateString(LOC,{year:'numeric',month:'long',day:'numeric'});}catch(e){return String(iso).slice(0,10);}}
function sheetHtml(x,logo){
  var m=x.m,r=x.r,ag=(ACC&&ACC.agency_name)||'';
  var meta=[[t('s_pet'),x.pet||'—'],[t('s_file'),x.ref||'—'],[t('s_date'),fmtDate(x.date)]];
  var h='<article class="pd-crate-print" lang="'+esc(L)+'"><header class="pd-head pro">'+(logo?'<img class="pd-hlogo" src="'+esc(logo)+'" alt="">':'<span></span>')+
    '<div><div class="pd-hagency">'+esc(ag)+'</div><div class="pd-hmeta">'+meta.map(function(z){return esc(z[0])+': <b>'+esc(z[1])+'</b>';}).join('<br>')+'</div></div><span></span></header>'+
    '<h1>'+esc(t('sheet_h'))+'</h1><section><h2>'+esc(t('s_meas'))+'</h2><table><tbody>'+
    [['A',t('A'),m.A],['B',t('B'),m.B],['C',t('C'),m.C],['D',t('D'),m.D]].map(function(z){return '<tr><th>'+esc(z[1])+'</th><td>'+esc(nf(z[2]))+' cm</td></tr>';}).join('')+
    '<tr><th>'+esc(t('bed'))+'</th><td>'+esc(nf(m.bedding))+' cm</td></tr>'+(m.kg!==null?'<tr><th>'+esc(t('w_h'))+'</th><td>'+esc(nf(m.kg))+' kg</td></tr>':'')+
    (m.snub?'<tr><th>'+esc(t('s_snub'))+'</th><td>'+esc(t('s_yes'))+'</td></tr>':'')+'</tbody></table></section>'+
    '<section><h2>'+esc(t('res_h'))+'</h2><p class="pd-crate-big">'+esc(dims([r.L,r.W,r.H]))+' <small>('+esc([r.L,r.W,r.H].map(function(v){return nf(v/2.54);}).join(' × '))+' in)</small></p>'+
    '<p>'+esc(t('formula'))+(m.snub?' '+esc(t('snub_on')):'')+'</p>'+
    '<p><b>'+esc(r.series?t('rec',{n:r.series}):t('rec_custom'))+'</b>'+(r.series?'<br>'+esc(t('rec_dims',{i:dims(r.inside_cm),o:dims(r.outside_cm)})):'')+'</p>'+(r.series?'<p class="pd-crate-small">'+esc(t('rec_note'))+'</p>':'')+'</section>'+
    '<section><h2>'+esc(t('w_h'))+'</h2><ul><li>'+esc(m.kg!==null?t('w_pet',{kg:nf(m.kg)}):t('w_none'))+'</li>'+(r.over14?'<li>'+esc(t('w_14'))+'</li>':'')+(r.volume_kg!==null?'<li>'+esc(t('w_vol',{v:nf(r.volume_kg)}))+'</li>':'')+'</ul></section>'+
    '<p class="pd-crate-disc">'+esc(t('disc'))+'</p><p class="pd-crate-small">'+esc(t('src'))+'</p>'+(ag?'<footer>'+esc(t('s_by',{agency:ag}))+'</footer>':'')+'</article>';
  return h;
}
function showSheet(x){
  if(!x)return;getLogo().then(function(logo){$('#pd-crate-sheet').innerHTML=sheetHtml(x,logo);$('#pd-crate-sheetwrap').hidden=false;});
}
function printSheet(){
  var x=LAST;if(!x)return;
  getLogo().then(function(logo){
    var f=document.createElement('iframe');f.className='pd-crate-frame';f.setAttribute('aria-hidden','true');f.tabIndex=-1;document.body.appendChild(f);
    var css=document.querySelector('link[href*="petdesk-crate.css"]');
    var d=f.contentDocument;d.open();d.write('<!doctype html><html lang="'+esc(L)+'"><head><meta charset="utf-8"><title>'+esc(t('sheet_h'))+(x.ref?' · '+esc(x.ref):'')+'</title>'+
      (css?'<link rel="stylesheet" href="'+esc(css.href)+'">':'')+'</head><body class="pd-crate-printbody">'+sheetHtml(x,logo)+'</body></html>');d.close();
    var go=function(){try{f.contentWindow.focus();f.contentWindow.print();}catch(e){}setTimeout(function(){f.remove();},60000);};
    if(css){var l=d.querySelector('link');l.onload=go;l.onerror=go;}else go();
  });
}
function saveCrate(){
  var ok=$('#pd-crate-ok');ok.hidden=true;
  var ref=$('#pd-crate-file').value;if(!ref){msg(t('err_file'));$('#pd-crate-file').focus();return;}
  var m=read();if(!m){msg(t('err_meas'));return;}msg('');
  var b=$('#pd-crate-save');b.disabled=true;
  API.call('crate-save',{ref:ref,pet_name:$('#pd-crate-pet').value.trim(),crate:m}).then(function(j){
    b.disabled=false;
    if(j._status===200&&j.crate){LAST={m:j.crate.input,r:j.crate.result,pet:j.crate.pet_name,ref:j.crate.ref,date:j.crate.created_at};ok.textContent=t('saved',{ref:ref});ok.hidden=false;loadList();}
    else if(j._status===401&&API.onAuthError)API.onAuthError(j);
    else msg(t('err_save'));
  });
}
function loadList(){
  var ref=$('#pd-crate-file').value,ul=$('#pd-crate-list');ul.innerHTML='';$('#pd-crate-none').hidden=false;
  if(!ref||!API)return;
  API.call('crate-list',{ref:ref}).then(function(j){
    if(j._status!==200||$('#pd-crate-file').value!==ref)return;var cs=j.crates||[];
    cs.forEach(function(c){var r=c.result,li=document.createElement('li');
      li.innerHTML='<time>'+esc(fmtDate(c.created_at))+'</time> '+(c.pet_name?'<b>'+esc(c.pet_name)+'</b> · ':'')+esc(dims([r.L,r.W,r.H]))+' · '+esc(r.series?t('rec',{n:r.series}):t('rec_custom'))+' <button class="btn-pro ghost sm" type="button">'+esc(t('open_sheet'))+'</button>';
      li.querySelector('button').addEventListener('click',function(){LAST={m:c.input,r:r,pet:c.pet_name,ref:c.ref,date:c.created_at};showSheet(LAST);});
      ul.appendChild(li);});
    $('#pd-crate-none').hidden=!!cs.length;
  });
}
document.addEventListener('petdesk:render',function(e){
  API=window.PetDesk||null;ACC=e.detail&&e.detail.account;build();
  var c=$('#pd-crate-card');if(!c)return;var pro=!!(ACC&&ACC.plan==='pro');c.hidden=!pro;if(!pro)return;
  fillFiles();
});
})();
