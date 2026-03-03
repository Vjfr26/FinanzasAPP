"use client"

import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay } from "swiper/modules";
import 'swiper/css';
import Link from "next/link"
import CardBox from "@/components/finance/common/CardBox"
import { Icon } from "@iconify/react"
import { useFinanceStore, selectAccountBalance } from "@/store/useFinanceStore"

const TopCards = () => {
  const { accounts, transactions, categories, budgets } = useFinanceStore();

  // Calculate some real metrics
  const totalBalance = accounts.reduce((acc, curr) => acc + selectAccountBalance({ accounts, transactions, categories, budgets, settings: { baseCurrency: 'MXN', defaultScope: 'PERSONAL' }, addTransaction: () => { }, updateTransaction: () => { }, deleteTransaction: () => { }, addAccount: () => { }, updateAccount: () => { }, deleteAccount: () => { }, addCategory: () => { }, updateCategory: () => { }, deleteCategory: () => { }, updateSettings: () => { } } as any, curr.id), 0);

  // High level metrics
  const TopCardInfo = [
    {
      key: "card1",
      title: "Balance Total",
      desc: `$${totalBalance.toLocaleString()}`,
      icon: "solar:wallet-2-linear",
      bgcolor: "bg-primary/10 dark:bg-primary/10",
      textclr: "text-primary dark:text-primary",
      url: "/accounts"
    },
    {
      key: "card2",
      title: "Cuentas",
      desc: `${accounts.length} Activas`,
      icon: "solar:banknote-2-linear",
      bgcolor: "bg-success/10 dark:bg-success/10",
      textclr: "text-success dark:text-success",
      url: "/accounts"
    },
    {
      key: "card3",
      title: "Categorías",
      desc: `${categories.length} Total`,
      icon: "solar:tag-linear",
      bgcolor: "bg-warning/10 dark:bg-warning/10",
      textclr: "text-warning dark:text-warning",
      url: "/categories"
    },
    {
      key: "card4",
      title: "Presupuestos",
      desc: `${budgets.length} Definidos`,
      icon: "solar:clipboard-list-linear",
      bgcolor: "bg-info/10 dark:bg-info/10",
      textclr: "text-info dark:text-info",
      url: "/budgets"
    },
    {
      key: "card5",
      title: "Transacciones",
      desc: `${transactions.length} Total`,
      icon: "solar:history-linear",
      bgcolor: "bg-secondary/10 dark:bg-secondary/10",
      textclr: "text-primary dark:text-primary",
      url: "/transactions"
    }
  ]

  return (
    <div className="w-full">
      <Swiper
        slidesPerView={5}
        spaceBetween={24}
        loop={true}
        freeMode={true}
        grabCursor={true}
        speed={5000}
        autoplay={{
          delay: 2500,
          disableOnInteraction: false,
        }}
        modules={[Autoplay]}
        breakpoints={{
          0: { slidesPerView: 1, spaceBetween: 10 },
          640: { slidesPerView: 2, spaceBetween: 14 },
          768: { slidesPerView: 3, spaceBetween: 18 },
          1030: { slidesPerView: 4, spaceBetween: 18 },
          1200: { slidesPerView: 5, spaceBetween: 24 },
        }}
        className="mySwiper"
      >
        {TopCardInfo.map((item) => (
          <SwiperSlide key={item.key}>
            <Link href={item.url}>
              <CardBox className={`shadow-none ${item.bgcolor} w-full border-none`}>
                <div className="text-center hover:scale-105 transition-all ease-in-out p-2">
                  <div className="flex justify-center mb-3">
                    <div className={`p-3 rounded-lg ${item.bgcolor}`}>
                      <Icon icon={item.icon} className={`text-3xl ${item.textclr}`} />
                    </div>
                  </div>
                  <p className={`font-semibold text-sm ${item.textclr} mb-1 opacity-80`}>
                    {item.title}
                  </p>
                  <h5 className={`text-xl font-bold ${item.textclr} mb-0`}>{item.desc}</h5>
                </div>
              </CardBox>
            </Link>
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  )
}
export { TopCards }