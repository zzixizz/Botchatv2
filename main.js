//////////////////////////////////////////////////////
//============== SILENT MODULE LOGS ===============//
//////////////////////////////////////////////////////

// Các prefix log không muốn hiện trên console.
// Vẫn cho phép log lỗi/warn quan trọng.
const SILENT_LOG_PREFIXES = [
    "[SING CACHE]",
    "[SING]",
    "[SONG CACHE]",
    "[SONG]",
    "[TRIEUPHU]",
    "[AUTOUPDATE]",
    "[JOINNOTI]",
    "[LEAVENOTI]"
];

const originalConsoleLog = console.log;
const originalConsoleInfo = console.info;

function shouldHideConsoleLog(args) {
    if (!args || !args.length) return false;

    const first = String(args[0]);

    return SILENT_LOG_PREFIXES.some(prefix =>
        first.trim().startsWith(prefix)
    );
}

console.log = function (...args) {
    if (shouldHideConsoleLog(args)) return;
    return originalConsoleLog.apply(console, args);
};

console.info = function (...args) {
    if (shouldHideConsoleLog(args)) return;
    return originalConsoleInfo.apply(console, args);
};

//////////////////////////////////////////////////////
//========= Require all variable need use =========//
//////////////////////////////////////////////////////

const moment = require("moment-timezone");
const {
    readdirSync,
    readFileSync,
    writeFileSync,
    existsSync,
    unlinkSync,
    rm,
    mkdirSync
} = require("fs-extra");

const { join, resolve } = require("path");
const { execSync } = require("child_process");
const logger = require("./utils/log.js");
const login = require("./fca-unofficial");
const axios = require("axios");

const listPackage =
    JSON.parse(readFileSync("./package.json")).dependencies;

const listbuiltinModules =
    require("module").builtinModules;


//////////////////////////////////////////////////////
//================ GLOBAL CLIENT ==================//
//////////////////////////////////////////////////////

global.client = new Object({
    commands: new Map(),
    events: new Map(),
    cooldowns: new Map(),
    eventRegistered: new Array(),
    handleSchedule: new Array(),
    handleReaction: new Array(),
    handleReply: new Array(),
    mainPath: process.cwd(),
    configPath: new String(),

    getTime: function (option) {
        switch (option) {
            case "seconds":
                return `${moment.tz("Asia/Ho_Chi_Minh").format("ss")}`;

            case "minutes":
                return `${moment.tz("Asia/Ho_Chi_Minh").format("mm")}`;

            case "hours":
                return `${moment.tz("Asia/Ho_Chi_Minh").format("HH")}`;

            case "date":
                return `${moment.tz("Asia/Ho_Chi_Minh").format("DD")}`;

            case "month":
                return `${moment.tz("Asia/Ho_Chi_Minh").format("MM")}`;

            case "year":
                return `${moment.tz("Asia/Ho_Chi_Minh").format("YYYY")}`;

            case "fullHour":
                return `${moment.tz("Asia/Ho_Chi_Minh").format("HH:mm:ss")}`;

            case "fullYear":
                return `${moment.tz("Asia/Ho_Chi_Minh").format("DD/MM/YYYY")}`;

            case "fullTime":
                return `${moment.tz("Asia/Ho_Chi_Minh").format("HH:mm:ss DD/MM/YYYY")}`;
        }
    }
});


//////////////////////////////////////////////////////
//================ GLOBAL DATA ====================//
//////////////////////////////////////////////////////

global.data = new Object({
    threadInfo: new Map(),
    threadData: new Map(),
    userName: new Map(),
    userBanned: new Map(),
    threadBanned: new Map(),
    commandBanned: new Map(),
    threadAllowNSFW: new Array(),
    allUserID: new Array(),
    allCurrenciesID: new Array(),
    allThreadID: new Array()
});


global.utils = require("./utils");

global.nodemodule = new Object();
global.config = new Object();
global.configModule = new Object();
global.moduleData = new Array();
global.language = new Object();


//////////////////////////////////////////////////////
//================ LOAD CONFIG ====================//
//////////////////////////////////////////////////////

let configValue;

try {
    global.client.configPath =
        join(global.client.mainPath, "config.json");

    configValue = require(global.client.configPath);

} catch {
    const tempPath =
        global.client.configPath.replace(/\.json/g, "") + ".temp";

    if (existsSync(tempPath)) {
        configValue = readFileSync(tempPath);
        configValue = JSON.parse(configValue);

        logger.loader(`Found: ${tempPath}`);
    }
}


try {
    for (const key in configValue) {
        global.config[key] = configValue[key];
    }

} catch {
    return logger.loader(
        "Can't load file config!",
        "error"
    );
}


//////////////////////////////////////////////////////
//================ DATABASE =======================//
//////////////////////////////////////////////////////

const {
    Sequelize,
    sequelize
} = require("./includes/database");


writeFileSync(
    global.client.configPath + ".temp",
    JSON.stringify(global.config, null, 4),
    "utf8"
);


//////////////////////////////////////////////////////
//================ LANGUAGE =======================//
//////////////////////////////////////////////////////

const langFile = (
    readFileSync(
        `${__dirname}/languages/${global.config.language || "en"}.lang`,
        { encoding: "utf-8" }
    )
).split(/\r?\n|\r/);

const langData = langFile.filter(
    item => item.indexOf("#") !== 0 && item !== ""
);

for (const item of langData) {

    const getSeparator = item.indexOf("=");

    const itemKey = item.slice(0, getSeparator);
    const itemValue = item.slice(
        getSeparator + 1,
        item.length
    );

    const head = itemKey.slice(
        0,
        itemKey.indexOf(".")
    );

    const key = itemKey.replace(
        head + ".",
        ""
    );

    const value = itemValue.replace(
        /\\n/gi,
        "\n"
    );

    if (typeof global.language[head] === "undefined") {
        global.language[head] = new Object();
    }

    global.language[head][key] = value;
}


global.getText = function (...args) {

    const langText = global.language;

    if (!langText.hasOwnProperty(args[0])) {
        throw `${__filename} - Not found key language: ${args[0]}`;
    }

    let text = langText[args[0]][args[1]];

    for (let i = args.length - 1; i > 0; i--) {

        const regEx = RegExp(`%${i}`, "g");

        text = text.replace(
            regEx,
            args[i + 1]
        );
    }

    return text;
};


//////////////////////////////////////////////////////
//================ APPSTATE =======================//
//////////////////////////////////////////////////////

let appStateFile;
let appState;

try {

    appStateFile = resolve(
        join(
            global.client.mainPath,
            global.config.APPSTATEPATH || "appstate.json"
        )
    );

    appState = require(appStateFile);

} catch {

    return logger.loader(
        global.getText(
            "mirai",
            "notFoundPathAppstate"
        ),
        "error"
    );
}


//////////////////////////////////////////////////////
//================ CHECK BAN ======================//
//////////////////////////////////////////////////////

function checkBan(checkban) {

    const home = global.utils.homeDir();

    if (existsSync("/home/runner/.miraigban")) {

        const readline = require("readline");
        const totp = require("totp-generator");

        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });

        if (global.handleListen) {
            global.handleListen.stopListening();
        }

        logger(
            global.getText(
                "mirai",
                "banDevice"
            ),
            "[ GLOBAL BAN ]"
        );

        rl.on("line", code => {

            code = String(code);

            if (
                isNaN(code) ||
                code.length !== 6
            ) {
                console.log(
                    global.getText(
                        "mirai",
                        "keyNotSameFormat"
                    )
                );

                return;
            }

            axios.get(
                "https://raw.githubusercontent.com/devnguyenit/GbanMirai/mainV2/listgban.json"
            )
            .then(response => {

                const secret = totp(
                    String(response.data)
                        .replace(/\s+/g, "")
                        .toLowerCase()
                );

                if (secret !== code) {

                    console.log(
                        global.getText(
                            "mirai",
                            "codeInputExpired"
                        )
                    );

                    return;
                }

                rm(
                    "/.miraigban",
                    { recursive: true },
                    () => {}
                );

                rl.close();

                logger(
                    global.getText(
                        "mirai",
                        "unbanDeviceSuccess"
                    ),
                    "[ GLOBAL BAN ]"
                );
            });
        });

        return;
    }


    return axios.get(
        "https://raw.githubusercontent.com/devnguyenit/GbanMirai/mainV2/listgban.json"
    )
    .then(dataGban => {

        const data = dataGban.data || {};

        for (const userID of global.data.allUserID) {

            if (
                data.hasOwnProperty(userID) &&
                !global.data.userBanned.has(userID)
            ) {

                global.data.userBanned.set(
                    userID,
                    {
                        reason: data[userID].reason,
                        dateAdded: data[userID].dateAdded
                    }
                );
            }
        }


        for (const threadID of global.data.allThreadID) {

            if (
                data.hasOwnProperty(threadID) &&
                !global.data.threadBanned.has(threadID)
            ) {

                global.data.threadBanned.set(
                    threadID,
                    {
                        reason: data[threadID].reason,
                        dateAdded: data[threadID].dateAdded
                    }
                );
            }
        }


        delete require.cache[
            require.resolve(global.client.configPath)
        ];

        const admin =
            require(global.client.configPath).ADMINBOT || [];


        for (const adminID of admin) {

            if (
                !isNaN(adminID) &&
                data.hasOwnProperty(adminID)
            ) {

                logger(
                    global.getText(
                        "mirai",
                        "userBanned",
                        data[adminID].dateAdded,
                        data[adminID].reason
                    ),
                    "[ GLOBAL BAN ]"
                );

                mkdirSync(
                    join(home[0], ".miraigban"),
                    { recursive: true }
                );

                if (home[1] === "win32") {
                    execSync(
                        `attrib +H +S "${join(home[0], ".miraigban")}"`
                    );
                }

                return process.exit(0);
            }
        }


        const currentID =
            checkban.getCurrentUserID();

        if (data.hasOwnProperty(currentID)) {

            logger(
                global.getText(
                    "mirai",
                    "userBanned",
                    data[currentID].dateAdded,
                    data[currentID].reason
                ),
                "[ GLOBAL BAN ]"
            );

            mkdirSync(
                join(home[0], ".miraigban"),
                { recursive: true }
            );

            if (home[1] === "win32") {
                execSync(
                    `attrib +H +S "${join(home[0], ".miraigban")}"`
                );
            }

            return process.exit(0);
        }


        return axios.get(
            "https://raw.githubusercontent.com/tandung1/Bot12/main/data.json"
        );

    })
    .catch(error => {
        throw new Error(error);
    });
}


//////////////////////////////////////////////////////
//================ LOAD BOT =======================//
//////////////////////////////////////////////////////

function onBot({ models: botModel }) {

    const loginData = {
        appState: appState
    };


    login(
        loginData,
        async (loginError, loginApiData) => {

            if (loginError) {

                return logger(
                    JSON.stringify(loginError),
                    "ERROR"
                );
            }


            // Giữ nguyên FCA options của bạn.
            // Không thêm LD_LIBRARY_PATH ở đây.
            loginApiData.setOptions(
                global.config.FCAOption
            );


            writeFileSync(
                appStateFile,
                JSON.stringify(
                    loginApiData.getAppState(),
                    null,
                    "\x09"
                )
            );


            global.client.api = loginApiData;

            global.config.version = "1.2.14";

            global.client.timeStart = Date.now();


            //////////////////////////////////////////////////
            //================ LOAD COMMANDS ===============//
            //////////////////////////////////////////////////

            const listCommand =
                readdirSync(
                    global.client.mainPath +
                    "/modules/commands"
                )
                .filter(command =>
                    command.endsWith(".js") &&
                    !command.includes("example") &&
                    !global.config.commandDisabled.includes(command)
                );


            for (const command of listCommand) {

                try {

                    const module =
                        require(
                            global.client.mainPath +
                            "/modules/commands/" +
                            command
                        );


                    if (
                        !module.config ||
                        !module.run ||
                        !module.config.commandCategory
                    ) {
                        throw new Error(
                            global.getText(
                                "mirai",
                                "errorFormat"
                            )
                        );
                    }


                    if (
                        global.client.commands.has(
                            module.config.name || ""
                        )
                    ) {
                        throw new Error(
                            global.getText(
                                "mirai",
                                "nameExist"
                            )
                        );
                    }


                    //////////////////////////////////////////////////
                    //================ DEPENDENCIES ================//
                    //////////////////////////////////////////////////

                    if (
                        module.config.dependencies &&
                        typeof module.config.dependencies === "object"
                    ) {

                        for (
                            const dependency
                            in module.config.dependencies
                        ) {

                            const dependencyPath =
                                join(
                                    __dirname,
                                    "nodemodules",
                                    "node_modules",
                                    dependency
                                );


                            try {

                                if (
                                    !global.nodemodule.hasOwnProperty(
                                        dependency
                                    )
                                ) {

                                    if (
                                        listPackage.hasOwnProperty(
                                            dependency
                                        ) ||
                                        listbuiltinModules.includes(
                                            dependency
                                        )
                                    ) {

                                        global.nodemodule[
                                            dependency
                                        ] = require(dependency);

                                    } else {

                                        global.nodemodule[
                                            dependency
                                        ] = require(dependencyPath);
                                    }
                                }

                            } catch {

                                logger.loader(
                                    global.getText(
                                        "mirai",
                                        "notFoundPackage",
                                        dependency,
                                        module.config.name
                                    ),
                                    "warn"
                                );


                                try {

                                    execSync(
                                        "npm --package-lock=false --save install " +
                                        dependency +
                                        (
                                            module.config.dependencies[
                                                dependency
                                            ] === "*" ||
                                            module.config.dependencies[
                                                dependency
                                            ] === ""
                                                ? ""
                                                :
                                                "@" +
                                                module.config.dependencies[
                                                    dependency
                                                ]
                                        ),
                                        {
                                            stdio: "inherit",
                                            env: process.env,
                                            shell: true,
                                            cwd: join(
                                                __dirname,
                                                "nodemodules"
                                            )
                                        }
                                    );

                                } catch (installError) {

                                    logger.loader(
                                        `Không thể cài dependency ${dependency}: ${installError.message}`,
                                        "error"
                                    );

                                    continue;
                                }


                                try {

                                    if (
                                        listPackage.hasOwnProperty(
                                            dependency
                                        ) ||
                                        listbuiltinModules.includes(
                                            dependency
                                        )
                                    ) {

                                        global.nodemodule[
                                            dependency
                                        ] = require(dependency);

                                    } else {

                                        global.nodemodule[
                                            dependency
                                        ] = require(dependencyPath);
                                    }

                                } catch (error) {

                                    logger.loader(
                                        `Dependency ${dependency} của ${module.config.name} không load được: ${error.message}`,
                                        "error"
                                    );
                                }
                            }
                        }
                    }


                    //////////////////////////////////////////////////
                    //================ ENV CONFIG =================//
                    //////////////////////////////////////////////////

                    if (module.config.envConfig) {

                        for (
                            const envConfig
                            in module.config.envConfig
                        ) {

                            if (
                                typeof global.configModule[
                                    module.config.name
                                ] === "undefined"
                            ) {
                                global.configModule[
                                    module.config.name
                                ] = {};
                            }


                            if (
                                typeof global.config[
                                    module.config.name
                                ] === "undefined"
                            ) {
                                global.config[
                                    module.config.name
                                ] = {};
                            }


                            if (
                                typeof global.config[
                                    module.config.name
                                ][envConfig] !== "undefined"
                            ) {

                                global.configModule[
                                    module.config.name
                                ][envConfig] =
                                    global.config[
                                        module.config.name
                                    ][envConfig];

                            } else {

                                global.configModule[
                                    module.config.name
                                ][envConfig] =
                                    module.config.envConfig[
                                        envConfig
                                    ] || "";
                            }


                            if (
                                typeof global.config[
                                    module.config.name
                                ][envConfig] === "undefined"
                            ) {

                                global.config[
                                    module.config.name
                                ][envConfig] =
                                    module.config.envConfig[
                                        envConfig
                                    ] || "";
                            }
                        }
                    }


                    //////////////////////////////////////////////////
                    //================ ONLOAD ======================//
                    //////////////////////////////////////////////////

                    if (module.onLoad) {

                        try {

                            module.onLoad({
                                api: loginApiData,
                                models: botModel
                            });

                        } catch (error) {

                            logger.loader(
                                `Lỗi onLoad ${module.config.name}: ${error.message}`,
                                "error"
                            );
                        }
                    }


                    if (module.handleEvent) {
                        global.client.eventRegistered.push(
                            module.config.name
                        );
                    }


                    global.client.commands.set(
                        module.config.name,
                        module
                    );

                } catch (error) {

                    // Không spam console khi module lỗi format.
                    // Chỉ ghi logger error nếu cần.
                }
            }


            //////////////////////////////////////////////////
            //================ LOAD EVENTS =================//
            //////////////////////////////////////////////////

            const events =
                readdirSync(
                    global.client.mainPath +
                    "/modules/events"
                )
                .filter(event =>
                    event.endsWith(".js") &&
                    !global.config.eventDisabled.includes(event)
                );


            for (const ev of events) {

                try {

                    const event =
                        require(
                            global.client.mainPath +
                            "/modules/events/" +
                            ev
                        );


                    if (
                        !event.config ||
                        !event.run
                    ) {
                        throw new Error(
                            global.getText(
                                "mirai",
                                "errorFormat"
                            )
                        );
                    }


                    if (
                        global.client.events.has(
                            event.config.name
                        )
                    ) {
                        throw new Error(
                            global.getText(
                                "mirai",
                                "nameExist"
                            )
                        );
                    }


                    //////////////////////////////////////////////////
                    //================ EVENT DEPENDENCIES ==========//
                    //////////////////////////////////////////////////

                    if (
                        event.config.dependencies &&
                        typeof event.config.dependencies === "object"
                    ) {

                        for (
                            const dependency
                            in event.config.dependencies
                        ) {

                            const dependencyPath =
                                join(
                                    __dirname,
                                    "nodemodules",
                                    "node_modules",
                                    dependency
                                );


                            try {

                                if (
                                    !global.nodemodule.hasOwnProperty(
                                        dependency
                                    )
                                ) {

                                    if (
                                        listPackage.hasOwnProperty(
                                            dependency
                                        ) ||
                                        listbuiltinModules.includes(
                                            dependency
                                        )
                                    ) {

                                        global.nodemodule[
                                            dependency
                                        ] = require(dependency);

                                    } else {

                                        global.nodemodule[
                                            dependency
                                        ] = require(dependencyPath);
                                    }
                                }

                            } catch {

                                logger.loader(
                                    global.getText(
                                        "mirai",
                                        "notFoundPackage",
                                        dependency,
                                        event.config.name
                                    ),
                                    "warn"
                                );
                            }
                        }
                    }


                    //////////////////////////////////////////////////
                    //================ EVENT ENV ==================//
                    //////////////////////////////////////////////////

                    if (event.config.envConfig) {

                        for (
                            const envConfig
                            in event.config.envConfig
                        ) {

                            if (
                                typeof global.configModule[
                                    event.config.name
                                ] === "undefined"
                            ) {
                                global.configModule[
                                    event.config.name
                                ] = {};
                            }


                            if (
                                typeof global.config[
                                    event.config.name
                                ] === "undefined"
                            ) {
                                global.config[
                                    event.config.name
                                ] = {};
                            }


                            if (
                                typeof global.config[
                                    event.config.name
                                ][envConfig] !== "undefined"
                            ) {

                                global.configModule[
                                    event.config.name
                                ][envConfig] =
                                    global.config[
                                        event.config.name
                                    ][envConfig];

                            } else {

                                global.configModule[
                                    event.config.name
                                ][envConfig] =
                                    event.config.envConfig[
                                        envConfig
                                    ] || "";
                            }


                            if (
                                typeof global.config[
                                    event.config.name
                                ][envConfig] === "undefined"
                            ) {

                                global.config[
                                    event.config.name
                                ][envConfig] =
                                    event.config.envConfig[
                                        envConfig
                                    ] || "";
                            }
                        }
                    }


                    //////////////////////////////////////////////////
                    //================ EVENT ONLOAD ================//
                    //////////////////////////////////////////////////

                    if (event.onLoad) {

                        try {

                            event.onLoad({
                                api: loginApiData,
                                models: botModel
                            });

                        } catch (error) {

                            logger.loader(
                                `Lỗi onLoad event ${event.config.name}: ${error.message}`,
                                "error"
                            );
                        }
                    }


                    global.client.events.set(
                        event.config.name,
                        event
                    );

                } catch (error) {
                    // Bỏ qua lỗi event để bot tiếp tục chạy.
                }
            }


            //////////////////////////////////////////////////
            //================ FINISH =======================//
            //////////////////////////////////////////////////

            const loadTime =
                ((Date.now() - global.client.timeStart) / 1000)
                    .toFixed(2);


            logger.loader(
                global.getText(
                    "mirai",
                    "finishLoadModule",
                    global.client.commands.size,
                    global.client.events.size
                )
            );


            logger.loader(
                `Thời gian khởi động: ${loadTime}s`
            );


            writeFileSync(
                global.client.configPath,
                JSON.stringify(
                    global.config,
                    null,
                    4
                ),
                "utf8"
            );


            const tempConfig =
                global.client.configPath + ".temp";

            if (existsSync(tempConfig)) {
                unlinkSync(tempConfig);
            }


            //////////////////////////////////////////////////
            //================ LISTENER ====================//
            //////////////////////////////////////////////////

            const listenerData = {
                api: loginApiData,
                models: botModel
            };


            const listener =
                require("./includes/listen")(
                    listenerData
                );


            function listenerCallback(error, message) {

                if (error) {

                    return logger(
                        global.getText(
                            "mirai",
                            "handleListenError",
                            JSON.stringify(error)
                        ),
                        "error"
                    );
                }


                if (
                    [
                        "presence",
                        "typ",
                        "read_receipt"
                    ].includes(message.type)
                ) {
                    return;
                }


                if (
                    global.config.DeveloperMode === true
                ) {
                    originalConsoleLog(message);
                }


                return listener(message);
            }


            global.handleListen =
                loginApiData.listenMqtt(
                    listenerCallback
                );


            try {

                await checkBan(loginApiData);

            } catch (error) {

                logger.loader(
                    `Check ban lỗi: ${error.message}`,
                    "warn"
                );
            }
        }
    );
}


//////////////////////////////////////////////////////
//================ CONNECT DATABASE ===============//
//////////////////////////////////////////////////////

(async () => {

    try {

        try {

            global.client.loggedMongoose = true;

            const {
                Model,
                DataTypes,
                Sequelize: SequelizeSQLite
            } = require("sequelize");


            const sequelize2 =
                new SequelizeSQLite({
                    dialect: "sqlite",
                    storage: __dirname +
                        "/includes/data.sqlite",
                    logging: false
                });


            class dataModel extends Model {}


            dataModel.init(
                {
                    threadID: {
                        type: DataTypes.STRING,
                        primaryKey: true
                    },

                    data: {
                        type: DataTypes.JSON,
                        defaultValue: {}
                    }
                },
                {
                    sequelize: sequelize2,
                    modelName: "antists"
                }
            );


            dataModel.findOneAndUpdate =
                async function (
                    filter,
                    update
                ) {

                    const doc =
                        await this.findOne({
                            where: filter
                        });


                    if (!doc) {
                        return null;
                    }


                    Object.keys(update).forEach(
                        key => {
                            doc[key] = update[key];
                        }
                    );


                    await doc.save();

                    return doc;
                };


            global.modelAntiSt =
                dataModel;


            await sequelize2.sync({
                force: false
            });


        } catch (error) {

            global.client.loggedMongoose = false;

            logger.loader(
                "Không thể kết nối dữ liệu ANTI SETTING",
                "[ CONNECT ]"
            );

            // Không in stack trace dài.
            logger.loader(
                error.message,
                "error"
            );
        }


        await sequelize.authenticate();


        const authentication = {
            Sequelize,
            sequelize
        };


        const models =
            require(
                "./includes/database/model"
            )(authentication);


        const botData = {
            models
        };


        onBot(botData);


    } catch (error) {

        logger(
            global.getText(
                "mirai",
                "successConnectDatabase",
                JSON.stringify(error)
            ),
            "[ DATABASE ]"
        );
    }
})();


//////////////////////////////////////////////////////
//================ ERROR HANDLING =================//
//////////////////////////////////////////////////////

process.on(
    "unhandledRejection",
    (err) => {

        // Không spam stack trace.
        if (
            global.config &&
            global.config.DeveloperMode === true
        ) {
            originalConsoleLog(
                "[UNHANDLED REJECTION]",
                err
            );
        }
    }
);