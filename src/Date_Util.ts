
export function getTodayString(): string {
  const today = new Date();
  const yy = (today.getFullYear() % 100).toString().padStart(2, "0");
  const mm = (today.getMonth() + 1).toString().padStart(2, "0");
  const dd = today.getDate().toString().padStart(2, "0");
  return `${yy}${mm}${dd}`;
}

export function getCurrentHour(): string {
  return new Date().getHours().toString().padStart(2, "0");
}

export function formatTime(yyMMddHHMM: string): string {
  // Eingabe: "2508242208" → Ausgabe: "22:08"
  return yyMMddHHMM.slice(-4, -2) + ":" + yyMMddHHMM.slice(-2);
}

export function timeLeft(time:string):number{
const today = new Date()
const currentTime = today.getHours() +":"+ today.getMinutes()
const hours = time.split(":")[0]
const minutes = time.split(":")[1]
if(parseInt(hours)<today.getHours()){
  return -1 //Train Left
}
const diffH =  parseInt(hours) - today.getHours()
//console.log(time + "diffH is: "+diffH)
var diff = 0
if(diffH == 0){
   diff =  parseInt(minutes) - today.getMinutes()
}else{
   diff = parseInt(minutes) + 60-today.getMinutes() + 60*(diffH-1)
}
//console.log(time + "diff is: "+diff)
if(diff < 0){
  return -1
}
if (diff>5){
    if (diff>10) {
      if (diff>15) {
        return 3
      }
      return 2
    }
    return 1
  }
  return 0
}