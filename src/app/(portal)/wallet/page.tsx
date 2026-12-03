"use client";

import { WalletCards } from "lucide-react";
import { useFarmerWalletQuery } from "@/data/api/farmer-wallet/farmer-wallet.hooks";
import { ENDPOINTS } from "@/lib/constants/endpoints.constant";
import { FarmerOperationPage } from "@/components/farmer-operation-page";
export default function WalletPage(){const query = useFarmerWalletQuery(); return <FarmerOperationPage endpoint={ENDPOINTS.FARMER.WALLET} query={query} icon={WalletCards} eyebrow="Tài chính minh bạch" title="Ví và giải ngân" description="Theo dõi doanh thu theo gói, phí nền tảng và lịch chuyển tiền về tài khoản ngân hàng." action="Rút tiền" actionHref="/wallet/withdraw" metrics={[{label:"Số dư khả dụng",tone:"green"},{label:"Chờ đối soát"},{label:"Giải ngân kế tiếp",tone:"blue"},{label:"Phí nền tảng"}]} featureTitle="Dòng tiền rõ từng cây, từng gói, từng kỳ" featureCopy="Mọi khoản thu, phí và giải ngân đều có đối soát; nhà vườn chủ động kế hoạch vật tư và mùa vụ tiếp theo." image="/images/honey-flowers.jpg"/>}
