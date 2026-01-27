import React from "react";

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang = "en">
            <body style = {{ margin: 0, fontFamily: "system-ui, sans-seriff"}}>
            {children}
            </body>
        </html>
    );
}

//this file is specifally because i would get an error saying the website is missing an html and body tag so i created this layout to have some simple html
//and some basic styling :)