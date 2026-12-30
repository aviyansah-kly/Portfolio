import type { Group } from './muscles'
export const equipment=['Semua','Tanpa alat','Dumbbell','Mesin gym'] as const
export interface Exercise {
  id:string
  name:string
  group:Group
  gear:1|2|3
  ace:string
  start:string
  end:string
  steps:string[]
  mistake:string
  cover:0|1
}
export const moves:Exercise[]=[
  {id:'knee',name:'Push-up Lutut',group:1,gear:1,ace:'13/bent-knee-push-up',cover:0,
    start:'Lengan lurus dengan lutut bertumpu di matras.',end:'Siku menekuk dan dada mendekati matras.',
    steps:['Tumpukan tangan selebar bahu di bawah bahu. Tarik lutut ke belakang sampai kepala, pinggul, dan lutut segaris.','Kencangkan perut lalu tekuk siku perlahan. Turunkan dada dan pinggul bersamaan.','Tekan telapak ke lantai untuk kembali ke posisi awal.'],
    mistake:'Pinggul turun lebih dulu. Pertahankan garis lurus dari bahu sampai lutut.'},
  {id:'press',name:'Dumbbell Chest Press',group:1,gear:2,ace:'19/chest-press',cover:1,
    start:'Dumbbell di samping dada, lengan bawah tegak.',end:'Dumbbell terangkat di atas dada.',
    steps:['Berbaring di bangku datar dengan kaki menapak. Rapatkan tulang belikat dan sangga kepala di bangku.','Pegang dumbbell di sisi dada. Jaga pergelangan tangan tepat di atas siku.','Dorong kedua dumbbell ke atas dada, lalu turunkan perlahan ke posisi semula.'],
    mistake:'Pergelangan menekuk ke belakang. Jaga agar tetap lurus dengan lengan bawah.'},
  {id:'machine',name:'Seated Chest Press',group:1,gear:3,ace:'188/seated-chest-press',cover:1,
    start:'Pegangan sejajar bagian tengah dada.',end:'Kedua lengan terulur ke depan.',
    steps:['Atur kursi agar pegangan sejajar tengah dada. Sandarkan punggung dan tapakkan kaki.','Genggam kedua pegangan dengan pergelangan lurus. Dorong ke depan tanpa mengunci siku.','Tekuk siku perlahan hingga pegangan kembali sejajar dada.'],
    mistake:'Bahu ikut maju dan terlepas dari sandaran. Jaga punggung atas tetap menempel.'},
  {id:'lateral',name:'Lateral Raise',group:3,gear:2,ace:'26/lateral-raise',cover:1,
    start:'Dumbbell di sisi paha, siku sedikit menekuk.',end:'Lengan terangkat ke samping setinggi bahu.',
    steps:['Berdiri tegak dengan telapak menghadap paha. Tekuk siku sedikit.','Angkat lengan ke samping sampai setinggi bahu. Pertahankan sudut siku.','Turunkan perlahan dan jaga badan tetap tenang.'],
    mistake:'Bahu ikut naik ke telinga. Pertahankan jarak antara bahu dan telinga.'},
  {id:'front',name:'Front Raise',group:3,gear:2,ace:'54/front-raise',cover:1,
    start:'Kedua dumbbell di depan paha.',end:'Lengan terangkat ke depan setinggi bahu.',
    steps:['Berdiri dengan kaki sedikit lebih lebar dari pinggul dan telapak menghadap paha.','Dengan siku sedikit menekuk, angkat dumbbell ke depan hingga setinggi bahu.','Turunkan beban perlahan dengan dada tetap tegak.'],
    mistake:'Badan mengayun ke belakang. Jaga perut tetap aktif sepanjang gerakan.'},
  {id:'row',name:'Seated Row',group:2,gear:3,ace:'168/seated-row',cover:1,
    start:'Duduk tegak, lengan menjangkau pegangan.',end:'Siku tertarik ke belakang dekat rusuk.',
    steps:['Atur kursi dan penyangga dada. Letakkan kaki di tumpuan dan genggam pegangan tanpa membungkuk.','Tarik siku ke belakang sambil mendekatkan tulang belikat. Jaga dada di penyangga.','Luruskan lengan perlahan tanpa membiarkan beban menarik badan ke depan.'],
    mistake:'Badan tersentak ke belakang. Gerakkan lengan dengan dada tetap tersangga.'},
  {id:'bird',name:'Bird Dog',group:2,gear:1,ace:'14/bird-dog',cover:1,
    start:'Bertumpu pada kedua tangan dan lutut.',end:'Lengan dan kaki berlawanan terulur segaris badan.',
    steps:['Posisikan tangan di bawah bahu dan lutut di bawah pinggul. Pandang matras.','Ulurkan satu lengan ke depan dan kaki berlawanan ke belakang. Pertahankan pinggul sejajar lantai.','Kembalikan tangan dan lutut perlahan, lalu ganti sisi.'],
    mistake:'Kaki diangkat terlalu tinggi hingga pinggang melengkung. Cukup luruskan kaki sejajar badan.'},
  {id:'curl',name:'Seated Biceps Curl',group:4,gear:2,ace:'44/seated-biceps-curl',cover:1,
    start:'Lengan turun di sisi badan, telapak ke depan.',end:'Siku menekuk, dumbbell mendekati bahu.',
    steps:['Duduk bersandar dengan telapak kaki menapak. Genggam dumbbell di sisi badan, telapak menghadap ke depan.','Dekatkan siku ke rusuk dan tekuk kedua siku untuk mengangkat dumbbell.','Turunkan dumbbell perlahan sambil menjaga posisi lengan atas.'],
    mistake:'Siku bergeser ke depan. Pertahankan siku di sisi badan.'},
  {id:'triceps',name:'Triceps Extension',group:4,gear:2,ace:'74/triceps-extension',cover:0,
    start:'Dumbbell di belakang kepala, siku menekuk.',end:'Lengan terulur di atas kepala.',
    steps:['Berdiri dengan satu kaki sedikit di depan. Pegang satu dumbbell dengan kedua tangan di atas kepala.','Jaga siku mengarah ke depan. Tekuk siku untuk menurunkan dumbbell perlahan ke belakang kepala.','Luruskan kembali lengan tanpa mengunci siku.'],
    mistake:'Punggung bawah melengkung. Kencangkan perut dan hindari mendorong rusuk ke depan.'},
  {id:'crunch',name:'Crunch',group:5,gear:1,ace:'52/crunch',cover:1,
    start:'Telentang dengan lutut ditekuk.',end:'Bahu sedikit terangkat dari matras.',
    steps:['Berbaring dengan telapak kaki menapak. Letakkan tangan ringan di belakang kepala.','Buang napas sambil mengangkat kepala dan tulang belikat ke arah paha. Jaga pinggang di matras.','Turunkan bahu perlahan sampai kembali ke matras.'],
    mistake:'Tangan menarik leher ke depan. Gunakan tangan hanya untuk menyangga kepala.'},
  {id:'plank',name:'Plank',group:5,gear:1,ace:'32/front-plank',cover:1,
    start:'Tengkurap, lengan bawah menempel di matras.',end:'Badan lurus bertumpu pada lengan bawah dan ujung kaki.',
    steps:['Letakkan siku di bawah bahu dan arahkan lengan bawah ke depan. Tumpukan ujung kaki di matras.','Kencangkan perut dan angkat badan sampai kepala, pinggul, dan tumit segaris.','Bernapas teratur saat menahan posisi. Turunkan badan perlahan untuk mengakhiri gerakan.'],
    mistake:'Pinggul terangkat terlalu tinggi. Jaga tetap segaris dengan bahu dan tumit.'},
  {id:'bridge',name:'Glute Bridge',group:6,gear:1,ace:'49/glute-bridge',cover:1,
    start:'Telentang, lutut ditekuk dan kaki menapak.',end:'Pinggul naik hingga sejajar dengan bahu dan lutut.',
    steps:['Berbaring dengan tangan di samping badan. Tekuk lutut dan tapakkan kaki selebar pinggul.','Tekan tumit dan kencangkan bokong sambil mengangkat pinggul. Biarkan bahu tetap di matras.','Turunkan pinggul perlahan hingga menyentuh matras.'],
    mistake:'Pinggang melengkung berlebihan di atas. Berhenti saat bahu, pinggul, dan lutut sudah segaris.'},
  {id:'kick',name:'Donkey Kick',group:6,gear:1,ace:'270/quadruped-bent-knee-hip-extensions',cover:1,
    start:'Kedua tangan dan lutut menjadi tumpuan.',end:'Satu paha sejajar badan dengan lutut tetap ditekuk.',
    steps:['Bertumpu pada tangan dan lutut, dengan pergelangan di bawah bahu dan lutut di bawah pinggul.','Pertahankan tekukan lutut sambil mengangkat satu paha ke belakang hingga sejajar badan.','Turunkan lutut ke matras dengan terkendali. Ulangi di sisi lain.'],
    mistake:'Pinggul terbuka ke samping. Jaga kedua sisi pinggul tetap menghadap matras.'},
  {id:'squat',name:'Bodyweight Squat',group:7,gear:1,ace:'135/bodyweight-squat',cover:1,
    start:'Berdiri dengan kaki sedikit lebih lebar dari pinggul.',end:'Pinggul turun ke belakang, lutut searah jari kaki.',
    steps:['Berdiri dengan ujung kaki sedikit mengarah keluar. Pertahankan seluruh telapak di lantai.','Dorong pinggul ke belakang dan tekuk lutut seperti hendak duduk. Ulurkan tangan ke depan untuk menjaga keseimbangan.','Tekan lantai dan luruskan pinggul serta lutut untuk berdiri kembali.'],
    mistake:'Lutut bergerak ke dalam. Arahkan lutut mengikuti arah jari kaki.'},
  {id:'legpress',name:'Seated Leg Press',group:7,gear:3,ace:'154/seated-leg-press',cover:0,
    start:'Punggung bersandar dan lutut menekuk sekitar 90 derajat.',end:'Kaki memanjang dengan lutut sedikit menekuk.',
    steps:['Atur kursi dan letakkan seluruh telapak pada papan. Pertahankan punggung dan pinggul di sandaran.','Dorong papan dengan kedua kaki sampai lutut hampir lurus.','Tekuk lutut perlahan hingga kembali ke posisi awal tanpa mengangkat pinggul.'],
    mistake:'Lutut terkunci saat mendorong. Sisakan sedikit tekukan di ujung gerakan.'}
]
export const exercise=(id:string)=>moves.find(m=>m.id===id)!
