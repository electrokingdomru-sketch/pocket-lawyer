import React,{useEffect,useRef,useState} from "react";
import {CaseCabinet,type CaseStatus,type CabinetSnapshot} from "../packages/case-cabinet/index.ts";
import {applyCabinetAction,applyCabinetDeletion,adoptCabinetPreview,summarizeCabinet,backupFileAllowed,readEncryptedBackup,passphraseAllowed,type CabinetAction,type CabinetDeletion} from "./cabinet-ui-model.ts";
type T=(ru:string,en:string)=>string;
type Props={t:T;cabinet:CaseCabinet;replace:(next:CaseCabinet)=>void;download:(body:Blob,name:string)=>void};
const statuses=["open","paused","closed"] as const;
const statusLabel=(s:CaseStatus,t:T)=>s==="open"?t("Открыто","Open"):s==="paused"?t("Приостановлено","Paused"):t("Закрыто","Closed");
const stamp=(s:string)=>s.replace("T"," ").replace(/\.\d{3}Z$/," UTC");
const cryptoReady=()=>typeof globalThis.isSecureContext==="boolean"&&globalThis.isSecureContext&&!!globalThis.crypto?.subtle&&typeof globalThis.crypto?.randomUUID==="function";
function Summary({snapshot,t}:{snapshot:CabinetSnapshot;t:T}){
 const s=summarizeCabinet(snapshot);
 return <p>{t("Дел","Cases")}: {s.cases} · {t("Заметок","Notes")}: {s.notes} · {t("Задач","Tasks")}: {s.tasks} · {t("Маркеров версий","Version markers")}: {s.versions}</p>;
}
export function CabinetUI({t,cabinet,replace,download}:Props){
 const [snapshot,setSnapshot]=useState(()=>cabinet.snapshot());
 const [selected,setSelected]=useState<string|null>(()=>cabinet.snapshot().cases[0]?.id||null);
 const [title,setTitle]=useState(""),[rename,setRename]=useState(""),[note,setNote]=useState(""),[task,setTask]=useState(""),[dueDate,setDueDate]=useState("");
 const [pendingDelete,setPendingDelete]=useState<{action:CabinetDeletion;label:string}|null>(null);
 const [message,setMessage]=useState<{error:boolean;text:string}|null>(null);
 const [busy,setBusy]=useState(false),[preview,setPreview]=useState<CaseCabinet|null>(null),[confirmRestore,setConfirmRestore]=useState(false);
 const [backup,setBackup]=useState<File|null>(null);
 const exportPass=useRef<HTMLInputElement>(null),exportAgain=useRef<HTMLInputElement>(null),importPass=useRef<HTMLInputElement>(null),fileInput=useRef<HTMLInputElement>(null);
 const alive=useRef(true),operation=useRef(false),confirmPanel=useRef<HTMLElement>(null);
 const supported=cryptoReady();
 useEffect(()=>{
  alive.current=true;
  const inputs=[exportPass.current,exportAgain.current,importPass.current,fileInput.current];
  return ()=>{alive.current=false;for(const input of inputs)if(input)input.value="";};
 },[]);
 useEffect(()=>{const s=cabinet.snapshot();setSnapshot(s);setSelected(s.cases[0]?.id||null);setRename("");setNote("");setTask("");setDueDate("");},[cabinet]);
 useEffect(()=>{if(pendingDelete||preview)confirmPanel.current?.focus()},[pendingDelete,preview]);
 const current=snapshot.cases.find(c=>c.id===selected)||null;
 const locked=!supported||busy||!!preview||!!pendingDelete;
 const inform=(text:string,error=false)=>{if(alive.current)setMessage({text,error})};
 const clearPasswords=()=>{for(const r of [exportPass,exportAgain,importPass])if(r.current)r.current.value=""};
 const clearFile=()=>{if(fileInput.current)fileInput.current.value="";setBackup(null)};
 const refresh=(id?:string)=>{const s=cabinet.snapshot();setSnapshot(s);if(id!==undefined)setSelected(id);else if(selected&&!s.cases.some(c=>c.id===selected))setSelected(s.cases[0]?.id||null)};
 function act(action:CabinetAction){
  if(locked||operation.current)return false;
  try{const id=applyCabinetAction(cabinet,action);refresh(typeof id==="string"?id:undefined);inform(t("Изменение только в памяти вкладки.","Changed in tab memory only."));return true}
  catch{inform(t("Действие отклонено. Проверьте непустой текст, даты и лимиты кабинета.","Action refused. Check nonempty text, dates and cabinet limits."),true);return false}
 }
 function choose(id:string){if(locked)return;setSelected(id);setRename("");setNote("");setTask("");setDueDate("");setMessage(null)}
 function askDelete(action:CabinetDeletion,label:string){if(!locked&&!operation.current){setPendingDelete({action,label});setMessage(null)}}
 function confirmDelete(){
  if(!pendingDelete||busy||preview||!supported||operation.current)return;
  try{applyCabinetDeletion(cabinet,pendingDelete.action,true);refresh();setRename("");setNote("");setTask("");setDueDate("");inform(t("Удалено из текущего кабинета. Скачанные копии не удалены.","Removed from current cabinet. Downloaded backups remain."))}
  catch{inform(t("Удаление отклонено, кабинет не заменён.","Deletion refused; cabinet not replaced."),true)}
  finally{setPendingDelete(null)}
 }
 async function exportBackup(){
  if(locked||operation.current)return;
  const pass=exportPass.current?.value||"",again=exportAgain.current?.value||"";
  clearPasswords();
  if(!passphraseAllowed(pass)||pass!==again){inform(t("Пароль должен совпадать, содержать не менее 12 символов (до 256 UTF-16), без некорректного Unicode.","Passphrases must match, have at least 12 characters (up to 256 UTF-16 units), and valid Unicode."),true);return;}
  operation.current=true;setBusy(true);setMessage(null);
  try{
   const encrypted=await cabinet.exportEncrypted(pass);
   // WebCrypto may finish after navigation; never download from an unmounted view.
   if(!alive.current)return;
   download(new Blob([encrypted],{type:"application/json"}),"PocketLawyer-cabinet.encrypted.json");
   inform(t("Зашифрованный файл подготовлен к скачиванию. Проверьте, что браузер его сохранил; пароль не входит в файл.","Encrypted file offered for download. Check that the browser saved it; passphrase is not included."));
  }catch{inform(t("Не удалось создать защищённую копию. Данные не отправлялись; незашифрованная копия не создавалась.","Encrypted backup failed. No data was sent and no unencrypted backup was created."),true)}
  finally{operation.current=false;if(alive.current){clearPasswords();setBusy(false)}}
 }
 async function importBackup(){
  if(locked||operation.current)return;
  const pass=importPass.current?.value||"",localFile=backup;
  clearPasswords();clearFile();
  if(!localFile||!backupFileAllowed(localFile)||!passphraseAllowed(pass)){inform(t("Выберите непустой зашифрованный файл до 700 КБ и введите пароль не менее 12 символов.","Choose a nonempty encrypted backup up to 700 KB and enter the passphrase (at least 12 characters)."),true);return}
  operation.current=true;setBusy(true);setMessage(null);setConfirmRestore(false);
  try{
   const raw=await readEncryptedBackup(localFile);
   if(!alive.current)return;
   const candidate=await CaseCabinet.importEncrypted(raw,pass);
   if(!alive.current)return;
   setPreview(candidate);inform(t("Копия расшифрована отдельно. Текущий кабинет не изменён.","Backup decrypted separately. Current cabinet unchanged."));
  }catch{inform(t("Копия отклонена: возможны неверный пароль, повреждение, неподдерживаемый формат или недоступное шифрование. Текущий кабинет не изменён.","Backup refused: wrong passphrase, damage, unsupported format or encryption unavailable. Current cabinet unchanged."),true)}
  finally{operation.current=false;if(alive.current){clearPasswords();setBusy(false)}}
 }
 function restore(){
  if(!preview||!confirmRestore||busy||pendingDelete||operation.current||!supported)return;
  try{
   const adopted=adoptCabinetPreview(cabinet,preview,true);
   replace(adopted);setSnapshot(adopted.snapshot());setPreview(null);setConfirmRestore(false);
   clearPasswords();clearFile();inform(t("Текущий кабинет заменён подтверждённой копией, только в памяти.","Current cabinet replaced by the confirmed backup, in memory only."));
  }catch{inform(t("Замена отклонена.","Replacement refused."),true)}
 }
 function discardPreview(){setPreview(null);setConfirmRestore(false);clearPasswords();clearFile();inform(t("Предпросмотр отменён. Текущий кабинет не изменён.","Preview discarded. Current cabinet unchanged."))}
 return <section className="cabinet-ui">
  <section className="panel cabinet-warning" role="note">
   <h2>{t("Дела в памяти вкладки","Cases in tab memory")}</h2>
   <p>{t("Экспериментальный кабинет: названия, заметки, задачи и маркеры версий. Не загружайте реальные документы, персональные или конфиденциальные данные до проверки безопасности. Нет аккаунта, облачного хранения, уведомлений или автосохранения.","Experimental cabinet for titles, notes, tasks and version markers. Do not enter real documents, personal or confidential data before security verification. No account, cloud storage, notifications or autosave.")}</p>
   <p>{t("Перезагрузка или закрытие вкладки теряет изменения. Даты задач указаны вами и не являются проверенными юридическими сроками. Шифрование защищает файл резервной копии, но не открытый сеанс и не скомпрометированное устройство. JavaScript не гарантирует безопасное стирание памяти. Это не сертифицированное хранилище.","Reloading or closing the tab loses changes. Your task dates are not verified legal deadlines. Encryption protects the backup file, not an open session or compromised device. JavaScript cannot guarantee secure memory erasure. This is not a certified vault.")}</p>
   {!supported&&<p role="alert" className="cabinet-error">{t("Защищённый контекст или WebCrypto недоступны. Кабинет отключён; небезопасного режима нет. Откройте актуальный браузер по HTTPS или локальному адресу.","Secure context or WebCrypto unavailable. Cabinet disabled; no insecure fallback. Use a current browser via HTTPS or loopback.")}</p>}
   <Summary snapshot={snapshot} t={t}/>
   {message&&<p role={message.error?"alert":"status"} className={message.error?"cabinet-error":""}>{message.text}</p>}
   {busy&&<p role="status">{t("Локальная криптографическая операция… Не покидайте экран, если хотите получить результат.","Local cryptographic operation… Stay on this screen to receive the result.")}</p>}
  </section>
  {pendingDelete&&<section className="panel cabinet-confirm" tabIndex={-1} ref={confirmPanel} role="alert">
   <h3>{t("Подтвердите удаление","Confirm deletion")}</h3>
   <p>{pendingDelete.label}</p><p>{t("Будут удалены только сведения из памяти текущего кабинета. Отменить удаление нельзя; скачанные копии останутся.","Removes information from current cabinet memory only. Cannot undo; downloaded backups remain.")}</p>
   <div className="actions"><button type="button" className="primary" onClick={confirmDelete}>{t("Подтвердить удаление","Confirm deletion")}</button><button type="button" onClick={()=>setPendingDelete(null)}>{t("Отмена","Cancel")}</button></div>
  </section>}
  <div className="cabinet-layout">
   <section className="panel">
    <h3>{t("Список дел","Case list")}</h3>
    <form onSubmit={e=>{e.preventDefault();if(act({kind:"create",title})){setTitle("");setRename("");setNote("");setTask("");setDueDate("");}}}>
     <label htmlFor="cabinet-title">{t("Новое дело","New case")}</label><input id="cabinet-title" value={title} onChange={e=>setTitle(e.target.value)} disabled={locked} placeholder={t("Условное название","Synthetic title")}/>
     <button type="submit" className="primary" disabled={locked||!title.trim()}>{t("Создать дело","Create case")}</button>
    </form>
    <ul className="cabinet-cases">{snapshot.cases.map(c=><li key={c.id}><button className="cabinet-case" type="button" disabled={locked} aria-pressed={c.id===selected} onClick={()=>choose(c.id)}><strong>{c.title}</strong><small>{statusLabel(c.status,t)} · {c.tasks.filter(x=>!x.done).length} {t("открытых задач","open tasks")}</small></button></li>)}</ul>
    {!snapshot.cases.length&&<p>{t("Дел пока нет.","No cases yet.")}</p>}
    <button type="button" disabled={locked||!snapshot.cases.length} onClick={()=>askDelete({kind:"all"},t("Удалить все дела текущего кабинета?","Remove every case from the current cabinet?"))}>{t("Очистить кабинет","Clear cabinet")}</button>
   </section>
   {current&&<section className="panel cabinet-detail">
    <h3 className="cabinet-wrap">{current.title}</h3>
    <small>{t("Создано","Created")}: {stamp(current.createdAt)}</small>
    <form onSubmit={e=>{e.preventDefault();if(act({kind:"rename",id:current.id,title:rename}))setRename("")}}>
     <label htmlFor="cabinet-rename">{t("Новое название дела","New case title")}</label>
     <input id="cabinet-rename" value={rename} onChange={e=>setRename(e.target.value)} disabled={locked}/>
     <button type="submit" disabled={locked||!rename.trim()}>{t("Изменить название","Rename case")}</button>
    </form>
    <label htmlFor="cabinet-status">{t("Статус дела","Case status")}<select id="cabinet-status" disabled={locked} value={current.status} onChange={e=>act({kind:"status",id:current.id,status:e.target.value as CaseStatus})}>{statuses.map(s=><option value={s} key={s}>{statusLabel(s,t)}</option>)}</select></label>
    <h3>{t("Заметки","Notes")} ({current.notes.length}/50)</h3>
    <form onSubmit={e=>{e.preventDefault();if(act({kind:"note",id:current.id,text:note}))setNote("")}}>
     <label htmlFor="cabinet-note">{t("Новая заметка","New note")}<textarea id="cabinet-note" disabled={locked} value={note} onChange={e=>setNote(e.target.value)} rows={3}/></label>
     <button type="submit" disabled={locked||!note.trim()}>{t("Добавить заметку","Add note")}</button>
    </form>
    <ul className="cabinet-items">{current.notes.map(n=><li key={n.id}><p className="cabinet-wrap">{n.text}</p><small>{stamp(n.createdAt)}</small><button type="button" disabled={locked} onClick={()=>askDelete({kind:"item",id:current.id,collection:"notes",itemId:n.id},t("Удалить выбранную заметку?","Delete selected note?"))}>{t("Удалить заметку","Delete note")}</button></li>)}</ul>
    <h3>{t("Задачи","Tasks")} ({current.tasks.length}/100)</h3>
    <form onSubmit={e=>{e.preventDefault();if(act({kind:"task",id:current.id,title:task,dueDate})){setTask("");setDueDate("")}}}>
     <label htmlFor="cabinet-task">{t("Новая задача","New task")}<input id="cabinet-task" disabled={locked} value={task} onChange={e=>setTask(e.target.value)}/></label>
     <label htmlFor="cabinet-due">{t("Ваша дата задачи (необязательно)","Your task date (optional)")}<input type="date" id="cabinet-due" disabled={locked} value={dueDate} onChange={e=>setDueDate(e.target.value)}/></label>
     <button type="submit" disabled={locked||!task.trim()}>{t("Добавить задачу","Add task")}</button>
    </form>
    <ul className="cabinet-items">{current.tasks.map(a=><li key={a.id}><label className="check"><input type="checkbox" disabled={locked} checked={a.done} onChange={e=>act({kind:"done",id:current.id,taskId:a.id,done:e.target.checked})}/><span className="cabinet-wrap">{a.title}</span></label><small>{a.dueDate?t("Дата пользователя: ","User date: ")+a.dueDate:t("Без даты","No date")} · {a.done?t("Выполнено","Done"):t("Открыта","Open")}</small><button type="button" disabled={locked} onClick={()=>askDelete({kind:"item",id:current.id,collection:"tasks",itemId:a.id},t("Удалить выбранную задачу?","Delete selected task?"))}>{t("Удалить задачу","Delete task")}</button></li>)}</ul>
    <h3>{t("Маркеры версий","Version markers")} ({current.versions.length}/100)</h3>
    <p>{t("Маркеры фиксируют только идентификатор и время, без файла или его содержания.","Markers record an ID and time only, no file or content.")}</p>
    <button type="button" disabled={locked} onClick={()=>act({kind:"version",id:current.id})}>{t("Добавить маркер","Add marker")}</button>
    <ul className="cabinet-items">{current.versions.map(v=><li key={v.id}><small className="cabinet-wrap">{v.id} · {stamp(v.createdAt)}</small><button type="button" disabled={locked} onClick={()=>askDelete({kind:"item",id:current.id,collection:"versions",itemId:v.id},t("Удалить выбранный маркер?","Delete selected marker?"))}>{t("Удалить маркер","Delete marker")}</button></li>)}</ul>
    <button type="button" disabled={locked} onClick={()=>askDelete({kind:"case",id:current.id},t("Удалить выбранное дело со всеми заметками, задачами и маркерами?","Delete selected case and all its notes, tasks and markers?"))}>{t("Удалить дело","Delete case")}</button>
   </section>}
  </div>
  <section className="panel cabinet-backup">
   <h3>{t("Зашифрованная резервная копия","Encrypted backup")}</h3>
   <p>{t("Выберите длинную уникальную парольную фразу, минимум 12 символов. Слабый пароль можно подобрать; потерянный пароль не восстановить. Не сохраняйте пароль в браузере или рядом с файлом. Экспорт и восстановление только по вашему действию.","Choose a long unique passphrase of at least 12 characters. Weak passwords may be guessed; lost passphrases cannot be recovered. Do not save the passphrase in the browser or alongside the file. Export and restore only on your action.")}</p>
   <div className="pair">
    <form onSubmit={e=>{e.preventDefault();void exportBackup()}}>
     <h4>{t("Скачать копию","Download backup")}</h4>
     <label htmlFor="cabinet-export-pass">{t("Пароль новой копии","New backup passphrase")}<input id="cabinet-export-pass" ref={exportPass} type="password" autoComplete="off" disabled={locked}/></label>
     <label htmlFor="cabinet-export-again">{t("Повторите пароль","Repeat passphrase")}<input id="cabinet-export-again" ref={exportAgain} type="password" autoComplete="off" disabled={locked}/></label>
     <button type="submit" className="primary" disabled={locked}>{t("Зашифровать и скачать","Encrypt and download")}</button>
    </form>
    <form onSubmit={e=>{e.preventDefault();void importBackup()}}>
     <h4>{t("Восстановить из копии","Restore backup")}</h4>
     <label htmlFor="cabinet-file">{t("Выберите зашифрованную копию (до 700 КБ)","Select encrypted backup (up to 700 KB)")}<input id="cabinet-file" ref={fileInput} type="file" disabled={locked} onChange={e=>{
      const f=e.target.files?.[0]||null;clearPasswords();setPreview(null);setConfirmRestore(false);
      if(f&&!backupFileAllowed(f)){clearFile();inform(t("Файл пуст или больше 700 КБ.","File empty or larger than 700 KB."),true);}else{setBackup(f);setMessage(null);}
     }}/></label>
     <label htmlFor="cabinet-import-pass">{t("Пароль копии","Backup passphrase")}<input id="cabinet-import-pass" ref={importPass} type="password" autoComplete="off" disabled={locked}/></label>
     <button type="submit" disabled={locked||!backup}>{t("Расшифровать для предпросмотра","Decrypt for preview")}</button>
    </form>
   </div>
  </section>
  {preview&&<section className="panel cabinet-confirm" tabIndex={-1} ref={confirmPanel} aria-label={t("Предпросмотр восстановления","Restore preview")}>
   <h3>{t("Предпросмотр: текущий кабинет ещё не изменён","Preview: current cabinet unchanged")}</h3>
   <Summary snapshot={preview.snapshot()} t={t}/>
   <ul className="cabinet-items">{preview.snapshot().cases.map(c=><li key={c.id}><strong className="cabinet-wrap">{c.title}</strong><small>{statusLabel(c.status,t)} · {c.notes.length} {t("заметок","notes")} · {c.tasks.length} {t("задач","tasks")} · {c.versions.length} {t("маркеров","markers")}</small><details><summary>{t("Проверить содержимое","Inspect contents")}</summary>{c.notes.map(n=><p className="cabinet-wrap" key={n.id}>{n.text}</p>)}{c.tasks.map(a=><p className="cabinet-wrap" key={a.id}>{a.title} · {a.dueDate||t("без даты","no date")} · {a.done?t("выполнено","done"):t("открыта","open")}</p>)}{c.versions.map(v=><small className="cabinet-wrap" key={v.id}>{v.id} · {stamp(v.createdAt)}</small>)}</details></li>)}</ul>
   <p>{t("Замена полностью заменит текущий кабинет, не объединит дела. Перед заменой проверьте содержимое копии.","Replacement overwrites the entire current cabinet, not a merge. Inspect backup contents first.")}</p>
   <label className="check"><input type="checkbox" checked={confirmRestore} onChange={e=>setConfirmRestore(e.target.checked)}/>{t("Я подтверждаю замену всех текущих дел этой копией.","I confirm replacing all current cases with this backup.")}</label>
   <div className="actions"><button type="button" className="primary" disabled={!confirmRestore} onClick={restore}>{t("Заменить текущий кабинет","Replace current cabinet")}</button><button type="button" onClick={discardPreview}>{t("Отменить восстановление","Cancel restore")}</button></div>
  </section>}
 </section>;
}
