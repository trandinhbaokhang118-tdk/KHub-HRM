import React from "react";
import { createRoot } from "react-dom/client";
import { AdminConsole } from "./AdminConsole";
import "../fonts.css";
const organizations = [
 {id:"DN-001",name:"Mộc Coffee",owner_name:"Nguyễn Minh Anh",branch_count:12,active:true,owner_active:true},
 {id:"DN-002",name:"Nếp Kitchen",owner_name:"Trần Hoàng Nam",branch_count:9,active:true,owner_active:true},
 {id:"DN-003",name:"Lá Tea House",owner_name:"Lê Thanh Hà",branch_count:7,active:true,owner_active:true},
 {id:"DN-004",name:"Bếp Nhà",owner_name:"Phạm Gia Huy",branch_count:6,active:true,owner_active:true},
 {id:"DN-005",name:"An Bakery",owner_name:"Võ Ngọc Linh",branch_count:4,active:true,owner_active:true},
 {id:"DN-006",name:"Trạm Bistro",owner_name:"Đặng Quốc Bảo",branch_count:3,active:false,owner_active:true},
];
const locations = ["Nguyễn Huệ", "Thảo Điền", "Phú Nhuận", "Quận 3", "Bình Thạnh", "Tân Bình", "Quận 7", "Gò Vấp", "Bình Tân", "Thủ Đức", "Quận 10", "Quận 5"];
const branches = organizations.flatMap((o,oi)=>Array.from({length:o.branch_count},(_,i)=>({id:`CS-${oi+1}-${String(i+1).padStart(2,"0")}`,name:`${o.name} · ${locations[i]}`,address:`${24+i*13} ${["Nguyễn Huệ", "Xuân Thủy", "Phan Xích Long", "Võ Văn Tần"][i%4]}, TP. Hồ Chí Minh`,owner_name:o.owner_name,active:!(oi===5 || (oi===2 && i===6)),version:1})));
if (import.meta.env.DEV) createRoot(document.getElementById("root")!).render(<React.StrictMode><AdminConsole name="Quản trị KHub" organizations={organizations} branches={branches}/></React.StrictMode>);
