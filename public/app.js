const personInput=document.querySelector("#person");
const peopleList=document.querySelector("#people");
const numberHint=document.querySelector("#numberHint");
const pdfInput=document.querySelector("#pdf");
const fileTitle=document.querySelector("#fileTitle");
const fileSub=document.querySelector("#fileSub");
const filename=document.querySelector("#filename");
const submitBtn=document.querySelector("#submitBtn");
const form=document.querySelector("#uploadForm");
const statusBox=document.querySelector("#status");
let people=[];
let selectedPerson=null;

function safe(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function showStatus(message,type){statusBox.hidden=false;statusBox.className="status "+type;statusBox.textContent=message;}
function updateSelection(){
  selectedPerson=people.find(p=>p.name.toLowerCase()===personInput.value.trim().toLowerCase())||null;
  numberHint.textContent=selectedPerson?"Your assigned number: "+selectedPerson.number:"Choose a name from the list.";
  filename.textContent=selectedPerson?selectedPerson.number+".pdf":"Select your name first";
  updateButton();
}
function updateButton(){submitBtn.disabled=!(selectedPerson&&pdfInput.files.length);}
async function loadPeople(){
  try{
    const response=await fetch("/api/names");
    if(!response.ok)throw new Error();
    people=await response.json();
    peopleList.innerHTML=people.map(p=>'<option value="'+safe(p.name)+'"></option>').join("");
  }catch{showStatus("Could not load the participant list. Refresh or contact the organiser.","error");}
}
personInput.addEventListener("input",updateSelection);
pdfInput.addEventListener("change",()=>{
  const file=pdfInput.files[0];if(!file)return;
  fileTitle.textContent=file.name;fileSub.textContent=(file.size/1024/1024).toFixed(2)+" MB";updateButton();
});
form.addEventListener("submit",async event=>{
  event.preventDefault();if(!selectedPerson||!pdfInput.files[0])return;
  const file=pdfInput.files[0];
  if(!(file.type==="application/pdf"||file.name.toLowerCase().endsWith(".pdf"))){showStatus("Please choose a PDF file.","error");return;}
  if(file.size>20*1024*1024){showStatus("PDF must be 20 MB or smaller.","error");return;}
  const data=new FormData();data.append("name",selectedPerson.name);data.append("number",selectedPerson.number);data.append("pdf",file);
  submitBtn.disabled=true;submitBtn.querySelector("span:first-child").textContent="Uploading…";
  try{
    const response=await fetch("/api/upload",{method:"POST",body:data});
    const result=await response.json();if(!response.ok)throw new Error(result.error||"Upload failed.");
    showStatus("Upload successful! Your file was saved as "+result.filename+".","success");
    form.reset();selectedPerson=null;numberHint.textContent="Your assigned file number will appear here.";filename.textContent="Select your name first";fileTitle.textContent="Choose a PDF file";fileSub.textContent="Click to browse · Maximum 20 MB";
  }catch(error){showStatus(error.message,"error");}
  finally{submitBtn.querySelector("span:first-child").textContent="Upload PDF";updateButton();}
});
loadPeople();