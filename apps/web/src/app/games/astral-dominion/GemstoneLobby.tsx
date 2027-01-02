import {difficulties,difficultyGuide,difficultyGuideVI,type Difficulty} from "./bot";
import {OnlineLobbyFrame,SeatLobbyContent} from "../../online/OnlineLobbyFrame";
import "./gemstone-online.css";
import {gemstoneServerUrl,useGemstoneOnline} from "./useGemstoneOnline";
import {GemstoneConnectionNotice} from "./GemstoneConnectionNotice";
import type {Language} from "./i18n";
export function GemstoneLobby({net,lang,onLanguageChange}:{net:ReturnType<typeof useGemstoneOnline>;lang:Language;onLanguageChange:(language:Language)=>void}){
 const vi=lang==="vi";
 const label=(level:Difficulty)=>level[0].toUpperCase()+level.slice(1);
 return <OnlineLobbyFrame gameName="Gemstone Dynasty" themeClass="gemstone-online" language={lang}
 status={<GemstoneConnectionNotice net={net} lang={lang} available={!!gemstoneServerUrl}/>}
 actions={<><button type="button" lang="en" aria-label="English" aria-pressed={lang==="en"} onClick={()=>onLanguageChange("en")}>EN</button><button type="button" lang="vi" aria-label="Tiếng Việt" aria-pressed={lang==="vi"} onClick={()=>onLanguageChange("vi")}>VI</button></>}>
 {!!gemstoneServerUrl&&<SeatLobbyContent gameId="astral-dominion" net={net} levels={difficulties} defaultLevel="normal" fallbackBotLevel="normal" language={lang} hideEmptyNotice label={label} hint={level=>(vi?difficultyGuideVI:difficultyGuide)[level]}/>}
 </OnlineLobbyFrame>;
}
